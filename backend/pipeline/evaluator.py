# pipeline/evaluator.py
import json, re, httpx, asyncio
from pipeline.role_config import RoleConfig, ROLE_CONFIGS
from .embedder import retrieve

def merge_user_weights(config: RoleConfig,
                       weight_overrides: dict) -> RoleConfig:
    """
    Apply recruiter's weight overrides on top of template defaults.
    If overrides is empty dict, returns config unchanged.
    """
    if not weight_overrides:
        return config
    
    from dataclasses import replace
    new_criteria = []
    for c in config.criteria:
        new_weight = weight_overrides.get(c.key, c.default_weight)
        from dataclasses import replace as dc_replace
        new_criteria.append(dc_replace(c, default_weight=new_weight))
    
    return replace(config, criteria=new_criteria)


def build_rag_query(config: RoleConfig) -> str:
    """
    Build the search query that retrieves the most relevant chunks.
    Combines all criterion rag_query_hints weighted by their importance.
    Higher weight criteria contribute more to the query.
    """
    parts = []
    for c in sorted(config.criteria,
                    key=lambda x: x.default_weight, reverse=True):
        # Repeat hint proportional to weight so high-weight
        # criteria pull the search vector more strongly
        repeats = max(1, c.default_weight // 3)
        parts.extend([c.rag_query_hint] * repeats)
    return " ".join(parts)


def build_system_prompt(config: RoleConfig,
                        job_specific_text: str) -> str:
    criteria_lines = "\n".join([
        f"{i+1}. [{c.default_weight}/10 weight] "
        f"**{c.label}**: {c.description}"
        for i, c in enumerate(config.criteria)
    ])

    job_section = ""
    if job_specific_text and job_specific_text.strip():
        job_section = f"""

ADDITIONAL COMPANY-SPECIFIC REQUIREMENTS (treat as high priority):
{job_specific_text.strip()}
"""

    schema_keys = {c.key: {"score": 0, "reasoning": "string"}
                   for c in config.criteria}

    return f"""{config.system_prompt_persona}

You are evaluating a software engineering candidate for a {config.display_name} role based on real code they have shipped in public Pull Requests.

EVALUATION RUBRIC - score each criterion 1-10:
{criteria_lines}
{job_section}

--- CRITICAL RULES ---

1. YOU MUST ALWAYS PRODUCE A DEFINITIVE SCORE. Never say "Insufficient evidence". Even with limited samples, a skilled engineer can infer quality from what IS present. Treat absence of best practices as evidence of their absence. Treat clean, minimal code as signal of competence.

2. INFER LIKE AN EXPERIENCED INTERVIEWER. You are not a compiler - you are a senior engineer reviewing a sample of someone's work. Just as a technical interview evaluates a candidate from 45 minutes of code, you evaluate from these samples. Make confident, defensible judgments.

3. CALIBRATE AGAINST REAL-WORLD STANDARDS:
   - Score 8-10: Code that a senior engineer at a top-tier company (Google, Stripe, Airbnb) would approve without major comments
   - Score 5-7: Competent mid-level code - works correctly, some rough edges, shows understanding
   - Score 2-4: Junior-level patterns - functional but missing production concerns, over-engineered or naive approaches
   - Score 1: Critical failures - hardcoded credentials, unsafe patterns, fundamentally broken logic

4. DETECT THE DEVELOPER TIER from these signals:
   - Senior signals: error boundaries, graceful degradation, edge case handling, abstraction without over-engineering, clear naming, considers the reader
   - Mid-level signals: correct implementation, missing edge cases, some code smell, inconsistent patterns
   - Junior signals: copied patterns without understanding, magic numbers, no error handling, works but fragile

5. EVALUATE ON MATURITY, NOT JUST FEATURE MATCHING. Evaluate the developer holistically based on software engineering maturity, coding mannerisms, abstractions, and context. DO NOT penalize or score harshly simply because specific advanced architectures or domain-specific buzzwords are missing from the retrieved chunks. If you were looking for something specific and didn't find it, note it neutrally in your assessment but base the actual numerical score on the quality, safety, and maturity of the code that *is* visible.

6. WRITE DETAILED REASONING (minimum 2-3 specific sentences per criterion). Reference actual functions, patterns, or code seen. Do not write generic statements - cite what you observed.

7. Overall score = weighted average of criterion scores x 10, capped 1-100.
8. hire_recommendation: "strong_yes" (85+), "yes" (70-84), "maybe" (50-69), "no" (<50)

----------------------------------------------------------------------

Respond with ONLY a valid JSON object. No text before or after. No markdown fences.

REQUIRED JSON SCHEMA:
{{
  "overall_score": <integer 1-100>,
  "dimensions": {{
    {json.dumps(schema_keys, indent=4)[1:-1]}
  }},
  "top_prs": [
    {{
      "pr_number": <int>,
      "title": <string>,
      "repo": <string>,
      "summary": <2-3 sentence plain English summary of what this PR demonstrates about the candidate>,
      "signal_tags": [<3-5 short tags like "retry-logic", "async", "type-safe">]
    }}
  ],
  "hire_recommendation": <"strong_yes"|"yes"|"maybe"|"no">,
  "recruiter_notes": <2-3 paragraph plain English assessment. Paragraph 1: overall technical strengths observed. Paragraph 2: specific gaps or areas for improvement. Paragraph 3: hiring recommendation with reasoning.>,
  "role_specific_flags": {{}}
}}"""


def build_user_message(top_k_results: list,
                       config: RoleConfig) -> str:
    """
    Format the retrieved chunks into the user message.
    Group by PR so the LLM sees each PR's contributions together.
    """
    pr_groups = {}
    for text, meta, distance in top_k_results:
        pr_num = meta["pr_number"]
        if pr_num not in pr_groups:
            pr_groups[pr_num] = {
                "title": meta["pr_title"],
                "repo":  meta["repo"],
                "chunks": []
            }
        
        chunk_entry = f"[{meta['node_type']} in {meta['filename']}]\n{text}"
        
        # For infra chunks, append the signal analysis
        if meta.get("signals"):
            signals = json.loads(meta["signals"])
            active  = [k for k, v in signals.items()
                       if v is True and not k.startswith("no_")]
            absent  = [k for k, v in signals.items()
                       if v is True and k.startswith("no_")]
            if active:
                chunk_entry += f"\n[Signals detected: {', '.join(active)}]"
            if absent:
                chunk_entry += f"\n[Missing: {', '.join(absent)}]"
        
        pr_groups[pr_num]["chunks"].append(chunk_entry)

    # Format as readable context
    parts = []
    for pr_num, pr_data in pr_groups.items():
        pr_section = (
            f"=== PR #{pr_num}: {pr_data['title']} "
            f"({pr_data['repo']}) ===\n"
            + "\n---\n".join(pr_data["chunks"])
        )
        parts.append(pr_section)

    return "Evaluate the following code samples:\n\n" + "\n\n".join(parts)


from openai import AsyncOpenAI
from config import settings

async def call_llm(system: str, user: str,
                   provider: str = "ollama",
                   model_str: str = "qwen2.5",
                   custom_api_key: str = "") -> str:
    """
    Dispatches to the correct LLM provider.
    """
    if provider == "groq":
        return await _call_groq(system, user, model_str, custom_api_key)
    elif provider == "gemini":
        return await _call_gemini(system, user, model_str, custom_api_key)
    else:
        return await _call_ollama(system, user, model_str)


async def _call_ollama(system: str, user: str, model_str: str) -> str:
    """Local Ollama — no API key, fully private."""
    async with httpx.AsyncClient(timeout=180) as client:
        resp = await client.post(
            f"{settings.OLLAMA_BASE_URL}/api/chat",
            json={
                "model": model_str,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user",   "content": user},
                ],
                "stream": False,
                "options": {
                    "temperature": 0.1,
                    "num_ctx": 8192,
                }
            }
        )
    resp.raise_for_status()
    return resp.json()["message"]["content"]


async def _call_groq(system: str, user: str, model_str: str, custom_api_key: str = "") -> str:
    """
    Groq API — uses openai-compatible client.
    """
    api_key = custom_api_key or settings.GROQ_API_KEY
    if not api_key:
        raise ValueError(
            "API key not configured. "
            "Add it to your preferences or backend/.env")

    # If the user is using an openai model like "openai/gpt-oss-120b",
    # the client initialization base URL might need to just rely on GROQ_BASE_URL
    # if it's all routed via a single provider, but the prompt says they want
    # groq specifically.
    client = AsyncOpenAI(
        base_url=settings.GROQ_BASE_URL,
        api_key=api_key,
    )

    response = await client.chat.completions.create(
        model=model_str,
        messages=[
            {"role": "system", "content": system},
            {"role": "user",   "content": user},
        ],
        temperature=0.1,
        max_tokens=2048,
    )
    return response.choices[0].message.content


async def _call_gemini(system: str, user: str, model_str: str, custom_api_key: str = "") -> str:
    """
    Google AI Studio (Gemini) API using OpenAI Compatibility Layer
    """
    api_key = custom_api_key or settings.GEMINI_API_KEY
    if not api_key:
        raise ValueError(
            "Google AI Studio API key not configured. "
            "Add it to your preferences or backend/.env")

    client = AsyncOpenAI(
        base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
        api_key=api_key,
    )

    try:
        response = await client.chat.completions.create(
            model=model_str,
            messages=[
                {"role": "system", "content": system},
                {"role": "user",   "content": user},
            ],
            temperature=0.1,
        )
        return response.choices[0].message.content
    except Exception as e:
        raise ValueError(f"Gemini API Error: {str(e)}")


async def evaluate(collection_name: str,
                   config: RoleConfig,
                   job_specific_text: str,
                   provider: str = "ollama",
                   model_str: str = "qwen2.5",
                   custom_api_key: str = "",
                   rag_chunk_depth: int = 15
                   ) -> dict:

    # For local Ollama (7B model, 8192 ctx): cap at 20 chunks max.
    # The system prompt alone is ~2000 tokens; each chunk ~300 tokens.
    # Cloud models (Groq 70B, 128K ctx) can handle the full depth.
    effective_k = min(rag_chunk_depth, 20) if provider == "ollama" else rag_chunk_depth

    rag_query = build_rag_query(config)
    top_k     = retrieve(collection_name, rag_query, k=effective_k)

    if not top_k:
        raise ValueError("No chunks retrieved from vector store")

    # For Ollama: trim each individual chunk to 800 chars so we
    # don't blow the context window even with 20 chunks.
    if provider == "ollama":
        top_k = [(t[:800], m, d) for t, m, d in top_k]

    system_prompt = build_system_prompt(config, job_specific_text)
    user_message  = build_user_message(top_k, config)

    # Try up to 3 times to get valid JSON
    last_error = None
    for attempt in range(3):
        try:
            if attempt > 0:
                # On retry, prepend a corrective instruction
                user_message = (
                    f"Your previous response was invalid JSON. "
                    f"Return ONLY the JSON object, nothing else.\n\n"
                    + user_message
                )
            
            raw = await call_llm(system_prompt, user_message, provider=provider, model_str=model_str, custom_api_key=custom_api_key)
            
            # Strip markdown code fences if LLM added them
            raw = re.sub(r"```json\s*", "", raw)
            raw = re.sub(r"```\s*",     "", raw)
            raw = raw.strip()

            # Try direct parse first
            try:
                result = json.loads(raw)
            except json.JSONDecodeError:
                # Fallback: extract the first {...} block (handles truncated output
                # where the model added trailing text after closing brace)
                m = re.search(r'\{.*\}', raw, re.DOTALL)
                if m:
                    result = json.loads(m.group(0))
                else:
                    raise
            
            # Validate required keys
            required = ["overall_score", "dimensions",
                        "hire_recommendation", "recruiter_notes"]
            for key in required:
                if key not in result:
                    raise KeyError(f"Missing key: {key}")
            
            # Validate all criteria present in dimensions
            for c in config.criteria:
                if c.key not in result["dimensions"]:
                    result["dimensions"][c.key] = {
                        "score": 5,
                        "reasoning": "Not assessed in this evaluation."
                    }

            # Ensure role_specific_flags exists
            if "role_specific_flags" not in result:
                result["role_specific_flags"] = {}
            
            # Run deterministic special flag checks
            # These override LLM output for critical signals
            all_chunk_text = " ".join(t for t, _, _ in top_k)
            deterministic_flags = run_special_flags(
                all_chunk_text, config.special_flags)
            result["role_specific_flags"].update(deterministic_flags)

            # Provide raw chunks for the frontend PR-level drill-down feature
            result["raw_chunks"] = [{"text": t, "meta": m} for t, m, _ in top_k]

            return result

        except (json.JSONDecodeError, KeyError, AssertionError) as e:
            last_error = e
            await asyncio.sleep(1)

    raise RuntimeError(
        f"LLM failed to produce valid JSON after 3 attempts. "
        f"Last error: {last_error}"
    )


def run_special_flags(all_code: str,
                      flag_names: list[str]) -> dict:
    """
    Deterministic regex checks that run regardless of LLM output.
    These cannot be hallucinated — they either match or they don't.
    """
    results = {}
    
    checks = {
        "reentrancy_risk": (
            bool(re.search(
                r"\.call\{value|\.call\.value|\.transfer\(|\.send\(",
                all_code))
            and not bool(re.search(
                r"nonReentrant|ReentrancyGuard|_status", all_code))
        ),
        "integer_overflow_risk": (
            bool(re.search(r"pragma solidity \^?0\.[0-7]", all_code))
            and not bool(re.search(r"SafeMath|using SafeMath", all_code))
        ),
        "missing_access_control": (
            bool(re.search(
                r"function (withdraw|mint|burn|setOwner|upgrade)",
                all_code))
            and not bool(re.search(
                r"onlyOwner|require\(msg\.sender|hasRole|AccessControl",
                all_code))
        ),
        "hardcoded_address": bool(re.search(
            r"address\s*(?:public|private|internal)?\s*\w+\s*=\s*0x[a-fA-F0-9]{40}",
            all_code)),
        "selfdestruct_present": bool(re.search(
            r"\bselfdestruct\b|\bsuicide\b", all_code)),
        "hardcoded_secret_detected": bool(re.search(
            r'(?:password|secret|api_key|token|passwd)\s*[=:]\s*'
            r'["\'][A-Za-z0-9+/!@#$%]{8,}["\']',
            all_code, re.IGNORECASE)),
        "root_container_detected": bool(re.search(
            r"^USER root\b", all_code, re.MULTILINE)),
        "lookahead_bias_detected": bool(re.search(
            r"df\.shift\(-[1-9]|future|look.?ahead|forward.?fill.*train",
            all_code, re.IGNORECASE)),
        "no_vectorization_warning": bool(re.search(
            r"for .+ in (?:range|enumerate).*:\s*\n\s+.*df\[|"
            r"\.apply\(lambda.*for .+ in",
            all_code)),
    }
    
    # Only return flags that this role cares about
    for flag in flag_names:
        if flag in checks:
            results[flag] = checks[flag]
    
    return results