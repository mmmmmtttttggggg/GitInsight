# pipeline/ast_extractor.py
import re, json
from tree_sitter import Language, Parser
from .role_config import RoleConfig

# Build these once at import time
# You need to have compiled the grammars first:
# pip install tree-sitter
# Then clone and build each grammar you need
# tree-sitter repos: tree-sitter-python, tree-sitter-javascript,
# tree-sitter-typescript, tree-sitter-go, tree-sitter-rust,
# tree-sitter-solidity (community), tree-sitter-java

LANGUAGES = {}
_GRAMMAR_LOAD_ERRORS = {}

_LANG_NAMES = [
    "python", "javascript", "typescript",
    "go", "rust", "solidity", "java"
]

for _lang in _LANG_NAMES:
    try:
        LANGUAGES[_lang] = Language("build/languages.so", _lang)
    except Exception as e:
        _GRAMMAR_LOAD_ERRORS[_lang] = str(e)
        print(f"Warning: tree-sitter grammar '{_lang}' failed to load: {e}. "
              f"Files in this language will use heuristic extraction.")

if _GRAMMAR_LOAD_ERRORS:
    print(f"Loaded {len(LANGUAGES)}/{len(_LANG_NAMES)} language grammars. "
          f"Failed: {list(_GRAMMAR_LOAD_ERRORS.keys())}. "
          f"If you see 'Incompatible Language version', delete build/languages.so "
          f"and re-run: python build_languages.py")


def extract_chunks(prs: list, config: RoleConfig) -> list:
    """
    Route each file to the correct extractor based on
    its language and the role's extract_mode.
    """
    chunks = []
    for pr in prs:
        for file in pr["files"]:
            lang = file["language"]
            
            # Route to specialist extractor
            if lang == "notebook":
                new_chunks = extract_notebook_chunks(file, pr)
            
            elif config.extract_mode == "infrastructure":
                new_chunks = extract_infrastructure_chunks(file, pr)
            
            elif lang in LANGUAGES:
                new_chunks = extract_ast_chunks(
                    file, pr, LANGUAGES[lang], config)
            
            else:
                # Language not supported by tree-sitter
                # Fall back to heuristic line extraction
                new_chunks = extract_heuristic_chunks(file, pr)

            chunks.extend(new_chunks)
    
    return chunks


def get_added_code(patch: str) -> str:
    """Extract only the added lines (+) from a git diff patch."""
    lines = []
    for line in patch.split("\n"):
        if line.startswith("+") and not line.startswith("+++"):
            lines.append(line[1:])  # strip leading +
    return "\n".join(lines)


def extract_ast_chunks(file: dict, pr: dict,
                       language: Language,
                       config: RoleConfig) -> list:
    code = get_added_code(file["patch"])
    if len(code.strip()) < 30:
        return []

    parser = Parser()
    parser.set_language(language)
    tree = parser.parse(bytes(code, "utf-8"))

    chunks = []

    def walk(node):
        # Check if this node type is one we want for this role
        if node.type in config.target_node_types:
            text = code[node.start_byte:node.end_byte]
            text = strip_comments(text, file["language"])
            
            # Skip trivially small extractions
            if len(text.strip()) < 40:
                for child in node.children:
                    walk(child)
                return

            chunks.append({
                "text": text,
                "node_type": node.type,
                "language": file["language"],
                "filename": file["filename"],
                "pr_number": pr["pr_number"],
                "pr_title": pr["title"],
                "pr_body": pr["body"],
                "repo": pr["repo"],
                "source": "ast",
            })
            # Don't recurse into matched nodes —
            # avoids extracting inner functions separately
            # from their containing class (would be duplicate)
            return
        
        for child in node.children:
            walk(child)

    walk(tree.root_node)
    return chunks


def extract_notebook_chunks(file: dict, pr: dict) -> list:
    """
    .ipynb files are JSON. Extract code cells and run AST
    extraction on each cell's Python source.
    """
    code_added = get_added_code(file["patch"])
    
    try:
        nb = json.loads(code_added)
    except json.JSONDecodeError:
        return []

    chunks = []
    for i, cell in enumerate(nb.get("cells", [])):
        if cell["cell_type"] != "code":
            continue
        
        source = "".join(cell.get("source", []))
        if len(source.strip()) < 20:
            continue

        # Try AST extraction on cell source
        if "python" in LANGUAGES:
            parser = Parser()
            parser.set_language(LANGUAGES["python"])
            
            # Fake a diff patch format for the cell
            fake_file = {
                "patch": "\n".join(f"+{l}" for l in source.split("\n")),
                "filename": f"{file['filename']}::cell_{i}",
                "language": "python",
                "additions": len(source.split("\n")),
                "deletions": 0,
            }
            
            # Create a minimal config targeting python functions
            # Simpler: just parse the cell source directly
            tree = parser.parse(bytes(source, "utf-8"))
            cell_chunks = []

            def walk(node):
                if node.type in ["function_definition",
                                  "class_definition"]:
                    text = source[node.start_byte:node.end_byte]
                    cell_chunks.append({
                        "text": strip_comments(text, "python"),
                        "node_type": node.type,
                        "language": "python_notebook",
                        "filename": f"{file['filename']}:cell_{i}",
                        "pr_number": pr["pr_number"],
                        "pr_title": pr["title"],
                        "pr_body": pr["body"],
                        "repo": pr["repo"],
                        "source": "notebook_ast",
                    })
                    return
                for child in node.children:
                    walk(child)

            walk(tree.root_node)

            if cell_chunks:
                chunks.extend(cell_chunks)
            elif len(source) < 800:
                # No functions found but cell is short —
                # keep it whole (meaningful procedural cells)
                chunks.append({
                    "text": source,
                    "node_type": "notebook_cell",
                    "language": "python_notebook",
                    "filename": f"{file['filename']}:cell_{i}",
                    "pr_number": pr["pr_number"],
                    "pr_title": pr["title"],
                    "pr_body": pr["body"],
                    "repo": pr["repo"],
                    "source": "notebook_cell",
                })

    return chunks


# ── Infrastructure extraction — no AST, pure regex signal extraction ──

INFRA_SIGNAL_PATTERNS = {
    "has_health_check":      r"healthcheck|livenessProbe|readinessProbe|health_check",
    "has_resource_limits":   r"limits:|resources:\s*\n.*memory:|cpu:",
    "has_secret_mgmt":       r"secretKeyRef|vault\.|aws_secretsmanager|sops|sealed",
    "has_multi_stage_build": r"^FROM .+ AS \w+",
    "has_nonroot_user":      r"^USER (?!root\b)",
    "has_pipeline_stages":   r"^stages:|^jobs:",
    "has_rollback":          r"rollback|canary|blue.green",
    "has_monitoring":        r"prometheus|grafana|alertmanager|datadog",
    # Red flag patterns
    "hardcoded_secret_detected": (
        r'(?:password|secret|api_key|token|passwd)\s*[=:]\s*'
        r'["\'][A-Za-z0-9+/]{8,}["\']'
    ),
    "root_container_detected":   r"^USER root\b",
    "no_resource_limits":        None,  # absence detection — handled below
    "no_health_check":           None,  # absence detection — handled below
}

def extract_infrastructure_chunks(file: dict, pr: dict) -> list:
    code = get_added_code(file["patch"])
    if not code.strip():
        return []

    # Detect signals
    signals = {}
    for signal, pattern in INFRA_SIGNAL_PATTERNS.items():
        if pattern is None:
            continue  # absence signals handled below
        signals[signal] = bool(
            re.search(pattern, code, re.MULTILINE | re.IGNORECASE))

    # Absence signals (detected by NOT finding something)
    signals["no_resource_limits"] = not signals.get("has_resource_limits")
    signals["no_health_check"]    = not signals.get("has_health_check")

    return [{
        "text": code[:3000],   # cap at 3000 chars for the LLM
        "node_type": "infrastructure",
        "language": file["language"],
        "filename": file["filename"],
        "pr_number": pr["pr_number"],
        "pr_title": pr["title"],
        "pr_body": pr["body"],
        "repo": pr["repo"],
        "source": "infrastructure",
        "signals": signals,    # passed to LLM as structured context
    }]


def extract_heuristic_chunks(file: dict, pr: dict) -> list:
    """
    Fallback for unsupported languages.
    Extract blocks of added code separated by blank lines.
    Keeps blocks with >= 5 added lines.
    """
    code = get_added_code(file["patch"])
    blocks = re.split(r"\n{2,}", code)
    chunks = []
    for block in blocks:
        lines = [l for l in block.split("\n") if l.strip()]
        if len(lines) >= 5:
            chunks.append({
                "text": block,
                "node_type": "heuristic_block",
                "language": file["language"],
                "filename": file["filename"],
                "pr_number": pr["pr_number"],
                "pr_title": pr["title"],
                "pr_body": pr["body"],
                "repo": pr["repo"],
                "source": "heuristic",
            })
    return chunks


def strip_comments(code: str, language: str) -> str:
    if language in ("python", "python_notebook"):
        code = re.sub(r'#[^\n]*', '', code)
        code = re.sub(r'""".*?"""', '', code, flags=re.DOTALL)
        code = re.sub(r"'''.*?'''", '', code, flags=re.DOTALL)
    elif language in ("javascript", "typescript"):
        code = re.sub(r'//[^\n]*', '', code)
        code = re.sub(r'/\*.*?\*/', '', code, flags=re.DOTALL)
    elif language == "solidity":
        code = re.sub(r'//[^\n]*', '', code)
        code = re.sub(r'/\*.*?\*/', '', code, flags=re.DOTALL)
    elif language in ("go", "rust", "java"):
        code = re.sub(r'//[^\n]*', '', code)
        code = re.sub(r'/\*.*?\*/', '', code, flags=re.DOTALL)
    # Remove excessive blank lines left after stripping
    code = re.sub(r'\n{3,}', '\n\n', code)
    return code.strip()