import asyncio
import logging
import uuid
from datetime import datetime

from database import supabase as database
from config import settings
from pipeline.role_config import ROLE_CONFIGS
from pipeline.ingestion import fetch_prs
from pipeline.ast_extractor import extract_chunks
from pipeline.embedder import embed_and_store, delete_collection
from pipeline.evaluator import evaluate, merge_user_weights
from pipeline.pdf_generator import generate_pdf

logger = logging.getLogger(__name__)

# Global lock — Ollama is single-threaded, can only handle
# one LLM request at a time. This prevents two scans
# from calling Ollama simultaneously and hanging.
_llm_lock = asyncio.Lock()


async def update(scan_id: str, step: str,
                 detail: str, pct: int,
                 status: str = "running"):
    """Updates the scan row in Supabase after each pipeline step.
    Frontend polls this every 2 seconds to drive the progress UI."""
    try:
        database.table("scans").update({
            "current_step": step,
            "step_detail":  detail,
            "progress_pct": pct,
            "status":       status,
        }).eq("id", scan_id).execute()
    except Exception as e:
        # Never let a DB write failure crash the pipeline
        logger.warning(f"Status update failed for {scan_id}: {e}")


async def run_pipeline(scan_id: str,
                       config_dict: dict,
                       user_id: str):
    """
    Main pipeline orchestrator. Called as a FastAPI BackgroundTask
    so it runs after the HTTP response is already returned to frontend.

    Steps:
        1. GitHub fetch     — pull merged PRs filtered by role
        2. AST extraction   — parse + chunk code logic
        3. Embedding        — vectorize chunks into ChromaDB
        4. LLM evaluation   — RAG retrieval + scoring
        5. PDF generation   — build report, upload to Supabase Storage
    """
    collection_name = f"scan_{scan_id.replace('-', '_')}"

    try:
        # ── Config setup ──────────────────────────────────────────
        role     = config_dict["role"]
        username = config_dict["github_username"]
        provider   = config_dict.get("provider", "ollama")
        custom_key = config_dict.get("custom_api_key", "")
        # For Ollama: ALWAYS use settings.OLLAMA_MODEL (.env) — must match exactly what's pulled.
        # Ignore the frontend 'selected_model' because it might be sending a stale default name.
        # For Groq and Gemini: use whatever the user selected in the UI
        if provider == "ollama":
            model_str = settings.OLLAMA_MODEL
        elif provider == "gemini":
            model_str = config_dict.get("selected_model") or "gemini-2.5-flash"
        else:
            model_str = config_dict.get("selected_model") or "llama-3.3-70b-versatile"
        rag_k    = config_dict.get("rag_chunk_depth", 50)

        # PR fetch depth scaled up to provide enough code for the LLM
        # quick=15 PRs, standard=40 PRs, deep=80 PRs
        depth_map = {"quick": 15, "standard": 40, "deep": 80}
        pr_limit  = depth_map.get(config_dict.get("scan_depth",
                                                    "standard"), 40)

        # User may supply their own GitHub PAT for higher rate limits
        # Falls back to system PAT from .env
        pat = config_dict.get("github_pat") or settings.GITHUB_PAT

        # Get the base RoleConfig and apply any user weight overrides
        # e.g. recruiter slid "error_handling" from 9 → 10
        if role not in ROLE_CONFIGS:
            raise ValueError(f"Unknown role: {role}")

        base_config = ROLE_CONFIGS[role]
        config      = merge_user_weights(
            base_config,
            config_dict.get("rubric_weights", {})
        )

        # ── STEP 1: GitHub fetch ──────────────────────────────────
        await update(
            scan_id, "github_fetch",
            f"Connecting to GitHub, fetching PRs for @{username}...",
            5
        )

        prs = await fetch_prs(
            username=username,
            config=config,
            depth=pr_limit,
            pat=pat,
            excluded_repos=config_dict.get("excluded_repos", [])
        )

        if not prs:
            raise ValueError(
                f"No relevant merged Pull Requests found for "
                f"@{username} matching the {config.display_name} role. "
                f"The user may not have public PRs with matching "
                f"file types ({', '.join(config.file_extensions[:3])}...)."
            )

        await update(
            scan_id, "github_fetch",
            f"Fetched {len(prs)} relevant merged PRs",
            18
        )

        # ── STEP 2: AST extraction ────────────────────────────────
        await update(
            scan_id, "ast_parsing",
            "Parsing code structure with Tree-sitter...",
            22
        )

        chunks = extract_chunks(prs, config)

        if not chunks:
            raise ValueError(
                "No extractable code logic found after parsing. "
                "The PRs may contain only configuration files, "
                "binary assets, or file types not supported by "
                f"the {config.display_name} role parser."
            )

        total_files = sum(len(pr["files"]) for pr in prs)
        await update(
            scan_id, "ast_parsing",
            f"Extracted {len(chunks)} semantic chunks "
            f"from {total_files} files across {len(prs)} PRs",
            42
        )

        # ── STEP 3: Embedding ─────────────────────────────────────
        await update(
            scan_id, "embedding",
            f"Embedding {len(chunks)} code chunks into vector store...",
            48
        )

        embed_and_store(chunks, collection_name)

        await update(
            scan_id, "embedding",
            f"Stored {len(chunks)} vectors in ChromaDB "
            f"(collection: {collection_name[:20]}...)",
            60
        )

        # ── STEP 4: LLM evaluation ────────────────────────────────
        model_label = f"{model_str} via {provider.capitalize()}"
        if custom_key:
            model_label += " (Custom Key)"

        await update(
            scan_id, "evaluating",
            f"Retrieving top {rag_k} chunks · "
            f"Evaluating with {model_label}...",
            65
        )

        # Acquire lock before LLM call
        async with _llm_lock:
            result = await evaluate(
                collection_name=collection_name,
                config=config,
                job_specific_text=config_dict.get("job_specific_text", ""),
                provider=provider,
                model_str=model_str,
                custom_api_key=custom_key,
                rag_chunk_depth=rag_k,
            )

        await update(
            scan_id, "evaluating",
            f"Evaluation complete · "
            f"Score: {result.get('overall_score', '?')}/100",
            82
        )

        # ── STEP 5: PDF generation ────────────────────────────────
        await update(
            scan_id, "generating_pdf",
            "Generating PDF intelligence report...",
            87
        )

        pdf_url = generate_pdf(
            scan_id=scan_id,
            result=result,
            github_username=username,
            role=role
        )

        await update(
            scan_id, "generating_pdf",
            "PDF report ready",
            95
        )

        # ── Complete ──────────────────────────────────────────────
        database.table("scans").update({
            "status":        "complete",
            "current_step":  "complete",
            "step_detail":   "Analysis complete",
            "progress_pct":  100,
            "result":        result,
            "pdf_url":       pdf_url,
            # Denormalized for fast history list queries
            "overall_score": result.get("overall_score"),
        }).eq("id", scan_id).execute()

        logger.info(
            f"Pipeline complete for scan {scan_id} "
            f"(@{username}, {role}, model={model_str}, k={rag_k}) "
            f"score={result.get('overall_score')}"
        )

    except ValueError as e:
        # Known user-facing errors — show the message directly
        logger.warning(f"Pipeline user error [{scan_id}]: {e}")
        database.table("scans").update({
            "status":        "failed",
            "current_step":  "failed",
            "step_detail":   str(e),
            "progress_pct":  0,
        }).eq("id", scan_id).execute()

    except Exception as e:
        # Unexpected errors — log full traceback
        err_msg = str(e)
        logger.exception(
            f"Pipeline unexpected error [{scan_id}] "
            f"(@{config_dict.get('github_username')}, "
            f"{config_dict.get('role')}): {err_msg}"
        )
        
        # If it's a known API error (Groq/OpenAI), bubble it up
        if "401" in err_msg or "404" in err_msg or "API" in err_msg or "Authentication" in err_msg:
            step_detail = f"AI Provider Error: {err_msg}"
        else:
            step_detail = (
                "An unexpected error occurred. "
                "Please try again. If the problem persists, "
                "try a different scan depth or model."
            )

        database.table("scans").update({
            "status":        "failed",
            "current_step":  "failed",
            "step_detail":   step_detail,
            "progress_pct":  0,
        }).eq("id", scan_id).execute()

    finally:
        # Always clean up the ChromaDB collection
        # regardless of success or failure
        delete_collection(collection_name)
        logger.debug(
            f"Cleaned up ChromaDB collection {collection_name}")