# GitInsight — Automated GitHub Candidate Evaluation

> An AST-filtered Retrieval-Augmented Generation pipeline that reads a software engineer's real GitHub Pull Request history, extracts syntactically complete code chunks using Tree-sitter, embeds them into an ephemeral ChromaDB vector store, and uses an LLM to score the candidate against a configurable role rubric — producing a structured JSON result and a downloadable PDF report.

## Project Timeline

GitInsight is a personal project that was developed between March 2026 and April 2026. 
It was not published or added to a GitHub repository while it was being built.
This GitHub repository was created on December 6, 2026 to publish the completed project and make its source code available.

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Repository Layout](#repository-layout)
3. [Environment Variables](#environment-variables)
4. [Backend](#backend)
   - [Entry Point — main.py](#entry-point--mainpy)
   - [Configuration — config.py](#configuration--configpy)
   - [Database Client — database.py](#database-client--databasepy)
   - [Authentication — auth.py](#authentication--authpy)
   - [Routers](#routers)
     - [users.py](#routersuserspy)
     - [github.py](#routersgithubpy)
     - [scans.py](#routersscanspy)
     - [rubrics.py](#routersrubricspy)
   - [Pipeline](#pipeline)
     - [role\_config.py](#pipelinerole_configpy)
     - [orchestrator.py](#pipelineorchestratorpy)
     - [ingestion.py](#pipelineingestionpy)
     - [ast\_extractor.py](#pipelineast_extractorpy)
     - [embedder.py](#pipelineembedderpy)
     - [evaluator.py](#pipelineevaluatorpy)
     - [pdf\_generator.py](#pipelinepdf_generatorpy)
   - [Tree-sitter Setup — build\_languages.py](#tree-sitter-setup--build_languagespy)
5. [Frontend](#frontend)
   - [Vite + React Setup](#vite--react-setup)
   - [Tailwind Design System](#tailwind-design-system)
   - [Entry Point — main.jsx / App.jsx](#entry-point--mainjsx--appjsx)
   - [Lib](#lib)
     - [supabaseClient.js](#libsupabaseclientjs)
     - [axios.js](#libaxiosjs)
   - [Stores (Zustand)](#stores-zustand)
     - [authStore.js](#storeauthstorejs)
     - [scanStore.js](#storescanstorejs)
     - [uiStore.js](#storeuistorejs)
   - [Hooks](#hooks)
     - [useAuth.js](#hooksuseauthjs)
     - [useScan.js](#hooksusescanjs)
     - [useGithubPreview.js](#hooksusegithubpreviewjs)
   - [Pages](#pages)
     - [Landing.jsx](#pageslanding)
     - [Auth.jsx](#pagesauth)
     - [Dashboard.jsx](#pagesdashboard)
   - [Components — Layout](#components--layout)
   - [Components — Wizard](#components--wizard)
   - [Components — Progress](#components--progress)
   - [Components — Results](#components--results)
   - [Components — Shared](#components--shared)
   - [Constants](#constants)
6. [API Reference](#api-reference)
7. [Data Flow — End to End](#data-flow--end-to-end)
8. [Adding a New Role](#adding-a-new-role)
9. [Running in Production](#running-in-production)

---

## Quick Start

### Requirements

- Python 3.10+
- Node.js 18+
- A [Supabase](https://supabase.com) project
- A GitHub personal access token
- Ollama for local LLM evaluation, or a Groq/Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/mmmmmtttttggggg/GitInsight.git
cd GitInsight
```

### 2. Configure the backend

Create `backend/.env` and add the required service credentials:

```dotenv
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-supabase-service-key
GITHUB_PAT=your-github-personal-access-token
FRONTEND_URL=http://localhost:3000
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5-coder:7b
GROQ_API_KEY=
GEMINI_API_KEY=
```

Create and activate a virtual environment, install the dependencies, and build the
Tree-sitter grammar library.

**macOS/Linux**

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install fastapi uvicorn supabase pydantic-settings httpx \
  chromadb sentence-transformers tree-sitter==0.21.3 reportlab openai

git clone https://github.com/tree-sitter/tree-sitter-python
git clone https://github.com/tree-sitter/tree-sitter-javascript
git clone https://github.com/tree-sitter/tree-sitter-typescript
git clone https://github.com/tree-sitter/tree-sitter-go
git clone https://github.com/tree-sitter/tree-sitter-rust
git clone https://github.com/tree-sitter/tree-sitter-java
git clone https://github.com/JoranHonig/tree-sitter-solidity

python build_languages.py
```

**Windows**

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install fastapi uvicorn supabase pydantic-settings httpx chromadb `
  sentence-transformers tree-sitter==0.21.3 reportlab openai

git clone https://github.com/tree-sitter/tree-sitter-python
git clone https://github.com/tree-sitter/tree-sitter-javascript
git clone https://github.com/tree-sitter/tree-sitter-typescript
git clone https://github.com/tree-sitter/tree-sitter-go
git clone https://github.com/tree-sitter/tree-sitter-rust
git clone https://github.com/tree-sitter/tree-sitter-java
git clone https://github.com/JoranHonig/tree-sitter-solidity

python build_languages.py
```

Start the backend:

```bash
uvicorn main:app --reload --port 8000
```

Verify it with `http://localhost:8000/health`.

### 3. Configure and start the frontend

Create `frontend/.env`:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_API_BASE_URL=http://localhost:8000
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

### 4. Optional: start Ollama

For local LLM evaluation:

```bash
ollama pull qwen2.5-coder:7b
ollama serve
```

---

## Repository Layout

```
GitInsight/
├── .env                          # local placeholder (not used by the apps)
├── frontend/
│   ├── .env                      # create locally; contains Vite variables
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── main.jsx              # React root mount
│       ├── App.jsx               # Router + ToastContainer
│       ├── lib/
│       │   ├── supabaseClient.js # singleton Supabase client (anon key)
│       │   └── axios.js          # axios instance with JWT interceptor
│       ├── store/
│       │   ├── authStore.js      # user + token
│       │   ├── scanStore.js      # all wizard + scan + result state
│       │   └── uiStore.js        # sidebar open/close + toast queue
│       ├── hooks/
│       │   ├── useAuth.js        # login, register, signOut
│       │   ├── useScan.js        # startScan, poll, fetchResult, PDF
│       │   └── useGithubPreview.js # debounced username preview
│       ├── pages/
│       │   ├── Landing.jsx
│       │   ├── Auth.jsx
│       │   ├── Dashboard.jsx
│       │   └── NotFound.jsx
│       ├── components/
│       │   ├── layout/           # Sidebar, TopBar, ProtectedRoute
│       │   ├── landing/          # HeroSection, FeatureCards, etc.
│       │   ├── auth/             # LoginForm, RegisterForm, DemoButton
│       │   ├── wizard/           # 9 wizard step components
│       │   ├── progress/         # ProgressTimeline, StepItem, LiveCounter
│       │   ├── results/          # ResultsShell + 6 result sub-components
│       │   └── shared/           # Button, Input, Card, Badge, Spinner, Toast, Modal
│       ├── constants/
│       │   ├── roles.js          # ROLES display array
│       │   └── demoData.js       # DEMO_RESULT hardcoded JSON
│       └── styles/
│           └── index.css         # Tailwind directives + scrollbar
└── backend/
    ├── .env
    ├── main.py
    ├── config.py
    ├── database.py
    ├── auth.py
    ├── build_languages.py
    ├── build/
    │   └── languages.so          # compiled grammars — git-ignored
    ├── routers/
    │   ├── users.py
    │   ├── github.py
    │   ├── scans.py
    │   └── rubrics.py
    └── pipeline/
        ├── role_config.py
        ├── orchestrator.py
        ├── ingestion.py
        ├── ast_extractor.py
        ├── embedder.py
        ├── evaluator.py
        └── pdf_generator.py
```

---

## Environment Variables

### `backend/.env`

| Variable | Required | Default | Description |
|---|---|---|---|
| `SUPABASE_URL` | ✅ | — | Your Supabase project URL (`https://xyz.supabase.co`) |
| `SUPABASE_SERVICE_KEY` | ✅ | — | Service role key — full DB access, never expose to browser |
| `GITHUB_PAT` | ✅ | — | GitHub PAT with `repo` + `read:user` scopes |
| `FRONTEND_URL` | ✅ | `http://localhost:3000` | Added to CORS whitelist |
| `OLLAMA_BASE_URL` | ❌ | `http://localhost:11434` | Ollama API base |
| `OLLAMA_MODEL` | ❌ | `qwen2.5-coder:7b` | Ollama model name |
| `GROQ_API_KEY` | ❌ | `""` | From console.groq.com — starts with `gsk_` |
| `GROQ_MODEL` | ❌ | `llama-3.3-70b-versatile` | Groq model name |
| `GROQ_BASE_URL` | ❌ | `https://api.groq.com/openai/v1` | Groq OpenAI-compatible URL |
| `GEMINI_API_KEY` | ❌ | `""` | Google AI Studio API key |

### `frontend/.env`

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | ✅ | Same project URL as backend |
| `VITE_SUPABASE_ANON_KEY` | ✅ | Public anon key — safe to expose, restricted by RLS |
| `VITE_API_BASE_URL` | ✅ | FastAPI URL (`http://localhost:8000` in dev, proxied by Vite) |

> **Note:** Vite's dev server proxies all `/api/*` requests to `http://localhost:8000`, so `VITE_API_BASE_URL` is only used in production. During development, just use `/api/...` paths.

---

## Backend

The backend is a **FastAPI** application. All code lives in `backend/`. Start it with:

```bash
uvicorn main:app --reload --port 8000
```

### Entry Point — `main.py`

```python
app = FastAPI(title="GitAnalyzer API", version="1.0.0")

app.add_middleware(CORSMiddleware,
    allow_origins=["http://localhost:3000", settings.FRONTEND_URL],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

app.include_router(users.router,   prefix="/api/users")
app.include_router(github.router,  prefix="/api/github")
app.include_router(scans.router,   prefix="/api/scans")
app.include_router(rubrics.router, prefix="/api/rubrics")
```

Registers four router groups under `/api/*` and configures CORS. The `allow_credentials=True` flag is required because the frontend sends an `Authorization: Bearer ...` header, not a cookie.

There is a single unauthenticated route: `GET /health` → `{"status": "ok"}` used by uptime monitors.

---

### Configuration — `config.py`

Uses **pydantic-settings** (`BaseSettings`) to read all environment variables from `.env` automatically. The `settings` singleton is imported wherever a config value is needed.

```python
from config import settings
print(settings.OLLAMA_BASE_URL)  # "http://localhost:11434"
```

All secrets are kept out of source code. If a required variable is missing, pydantic raises a `ValidationError` at startup — fail-fast behaviour.

---

### Database Client — `database.py`

Creates a single **Supabase Python SDK** client using the **service key**. This client bypasses Row Level Security, giving the backend full table access.

```python
supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_KEY)
```

This module is imported by every router and pipeline module that needs database access. Do not create additional Supabase clients; use this singleton.

---

### Authentication — `auth.py`

Provides a single FastAPI dependency: `get_current_user`.

```python
async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    token = credentials.credentials
    response = supabase.auth.get_user(token)
    if not response.user:
        raise HTTPException(status_code=401, detail="Invalid token")
    return response.user
```

**How it works:** Every protected route declares `user = Depends(get_current_user)`. FastAPI extracts the `Authorization: Bearer <token>` header and passes the token to Supabase's `auth.get_user()`. If valid, the Supabase user object is injected into the route handler. If invalid or expired, a 401 is raised immediately.

The backend **never stores sessions** — it is fully stateless. Each request re-validates the JWT against Supabase.

---

### Routers

#### `routers/users.py`

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/users/register` | ✅ | Create app-level user row + empty rubric row after Supabase signup |
| `GET` | `/api/users/me` | ✅ | Return full user profile |

**Registration flow:** Supabase Auth creates the auth record (`supabase.auth.signUp`). Then the frontend calls `POST /api/users/register` to create the matching rows in `users` and `company_rubrics` tables. This is idempotent — calling it twice does nothing on the second call.

---

#### `routers/github.py`

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/github/preview/:username` | ✅ | Fast profile card + merged PR viability check |

Called while the recruiter types a username (debounced to 600ms by `useGithubPreview.js`). Fires two GitHub API requests in parallel: `GET /users/:username` and `GET /users/:username/repos`. Then fires a third to count merged PRs.

Returns:
```json
{
  "username": "torvalds",
  "name": "Linus Torvalds",
  "avatar_url": "https://avatars.githubusercontent.com/...",
  "public_repos": 7,
  "followers": 220000,
  "top_languages": ["C", "Python", "Shell"],
  "merged_pr_count": 42,
  "viable": true
}
```

`viable: false` means the user has no merged public PRs. The frontend disables the Analyze button and shows a warning rather than letting a scan run that will immediately fail.

Input cleaning handles: full URLs (`github.com/username`), `@username` prefix, trailing slashes.

---

#### `routers/scans.py`

The most important router. Handles the full scan lifecycle.

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/scans/create` | ✅ | Insert scan row (status: queued), fire background pipeline, return `scan_id` immediately |
| `GET` | `/api/scans/:id/status` | ✅ | Lightweight poll: returns `status, current_step, step_detail, progress_pct` only |
| `GET` | `/api/scans/:id` | ✅ | Full scan record including `result` JSON — only callable when `status == complete` |
| `GET` | `/api/scans/:id/pdf` | ✅ | Regenerate and return a fresh 24-hour signed Supabase Storage URL |
| `GET` | `/api/scans` | ✅ | Last 30 scans for sidebar history list |
| `DELETE` | `/api/scans/:id` | ✅ | Delete scan row + PDF from Supabase Storage |

**Request body for `POST /create`:**
```json
{
  "github_username": "octocat",
  "role": "backend",
  "scan_depth": "standard",
  "rubric_weights": { "error_handling": 10 },
  "job_specific_text": "Must have experience with distributed systems.",
  "excluded_repos": ["octocat/some-unrelated-repo"],
  "github_pat": "",
  "selected_model": "ollama",
  "rag_chunk_depth": 15
}
```

`scan_depth` maps to PR count: `quick=5`, `standard=15`, `deep=30`. The poll endpoint is intentionally lightweight — it selects only 4 columns so it stays fast under a high polling rate (every 2s from many browser tabs).

---

#### `routers/rubrics.py`

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/rubrics/template/:role` | ✅ | Default rubric for role, merged with user's saved weight overrides |
| `GET` | `/api/rubrics/company` | ✅ | User's saved weight override dict |
| `PUT` | `/api/rubrics/company` | ✅ | Save/overwrite weight override dict |

Called when the recruiter clicks a role card in the wizard. The template endpoint merges the default config weights from `role_config.py` with any overrides the user saved previously. This pre-populates the sliders for returning users without them having to re-adjust every time.

---

### Pipeline

All pipeline code lives in `backend/pipeline/`. The orchestrator imports and sequences the modules; no pipeline module imports another.

#### `pipeline/role_config.py`

Defines two dataclasses and the `ROLE_CONFIGS` dictionary:

**`CriterionConfig`** — represents one rubric dimension:
```python
@dataclass
class CriterionConfig:
    key: str            # machine identifier, e.g. "error_handling"
    label: str          # human label shown in UI, e.g. "Defensive Error Handling"
    description: str    # fed verbatim into the LLM system prompt
    default_weight: int # 1-10 importance weighting
    rag_query_hint: str # text used to bias the vector search for this criterion
```

**`RoleConfig`** — represents one engineering role:
```python
@dataclass
class RoleConfig:
    role: str
    display_name: str
    file_extensions: List[str]   # e.g. [".py", ".go", ".java"]
    path_patterns: List[str]     # e.g. ["routes/", "services/"]
    target_node_types: List[str] # e.g. ["function_definition"]
    criteria: List[CriterionConfig]
    system_prompt_persona: str
    min_additions: int = 10
    parser_language: Optional[str] = None
    extract_mode: str = "ast"    # "ast" | "infrastructure"
    special_flags: List[str] = field(default_factory=list)
```

**`ROLE_CONFIGS`** — the registry dict, keyed by role string:

| Role key | Display name | Extract mode | Special flags count |
|---|---|---|---|
| `backend` | Backend Engineering | ast | 0 |
| `frontend` | Frontend / Web Dev | ast | 0 |
| `web3` | Web3 / Blockchain | ast | 5 |
| `quant` | Quantitative Finance | ast | 2 |
| `ml` | ML / Data Engineering | ast | 0 |
| `devops` | DevOps / Infrastructure | infrastructure | 4 |
| `fullstack` | Fullstack | ast | 0 |

**To add a new role:** add a single `RoleConfig(...)` entry to `ROLE_CONFIGS`. Nothing else changes.

---

#### `pipeline/orchestrator.py`

The main background task. Called by `scans.py` via `background_tasks.add_task(run_pipeline, scan_id, config_dict, user_id)`.

**`run_pipeline(scan_id, config_dict, user_id)`**

Runs five stages sequentially, writing a progress update to Supabase after each. The frontend polls these updates every 2 seconds to drive the progress timeline UI.

```
Stage               DB step key        Progress %
────────────────────────────────────────────────
1. GitHub fetch     "github_fetch"     5 → 18
2. AST extraction   "ast_parsing"      22 → 42
3. Embedding        "embedding"        48 → 60
4. LLM evaluation   "evaluating"       65 → 82
5. PDF generation   "generating_pdf"   87 → 95
Complete            "complete"         100
```

A global `asyncio.Lock()` wraps the LLM call to prevent two concurrent Ollama requests from hanging each other (Ollama is single-threaded). The lock is still acquired for Groq calls for safety, but it's not strictly required there since Groq has its own rate limiting.

**Error handling:**
- `ValueError` → user-facing error messages (e.g. "No PRs found") written to `step_detail`
- Any other `Exception` → generic message + full traceback logged server-side
- `finally` block always deletes the ChromaDB collection regardless of outcome

---

#### `pipeline/ingestion.py`

**`fetch_prs(username, config, depth, pat, excluded_repos) → list`**

1. Calls `GET https://api.github.com/search/issues?q=author:{username}+type:pr+is:merged+is:public` with `per_page = min(depth * 3, 100)`. The 3× multiplier accounts for the large number of PRs that will be filtered out.

2. For each PR, calls `GET /repos/{owner}/{repo}/pulls/{pr_num}/files` to get the file list.

3. Applies two filter levels per file:
   - **Global exclusion:** `node_modules/`, `vendor/`, `*.min.js`, lock files, `dist/`, `__pycache__/`, image/data files
   - **Role inclusion:** file extension in `config.file_extensions` OR path contains a string from `config.path_patterns`

4. Skips PRs where total added lines across retained files < `config.min_additions`.

5. Skips PRs whose title matches trivial patterns: `^fix typo`, `^bump version`, `^update readme`, `^merge branch`, `^\bwip\b`, `^minor`, `^formatting`, `^lint`, `^update changelog/deps`.

6. Returns the filtered list, capped at `depth` items.

Helper functions:
- **`is_trivial_commit(title)`** — checks title against `TRIVIAL_PATTERNS` with `re.match`
- **`detect_language(filename)`** — maps file extension to a language string used downstream by the AST extractor

---

#### `pipeline/ast_extractor.py`

**`extract_chunks(prs, config) → list`**

Main dispatcher. For each file in each PR, routes to one of:

| Condition | Extractor called |
|---|---|
| `language == "notebook"` | `extract_notebook_chunks()` |
| `config.extract_mode == "infrastructure"` | `extract_infrastructure_chunks()` |
| language in `LANGUAGES` dict | `extract_ast_chunks()` |
| anything else | `extract_heuristic_chunks()` |

---

**`extract_ast_chunks(file, pr, language, config)`**

1. Calls `get_added_code(patch)` to extract only lines beginning with `+` from the git diff.
2. Parses with Tree-sitter's `Parser` using the pre-compiled language grammar.
3. Walks the syntax tree recursively with `walk(node)`:
   - If `node.type` is in `config.target_node_types`: extract the text slice, strip comments, append chunk, **stop recursion** (don't descend into matched node's children).
   - Otherwise: recurse into children.
4. Strips comments from each extracted chunk using `strip_comments(code, language)`.
5. Skips chunks shorter than 40 characters.

Stopping recursion at a matched node is critical: it prevents extracting inner functions separately from their enclosing class, which would produce redundant embeddings and noisy retrieval results.

---

**`extract_notebook_chunks(file, pr)`**

Parses `.ipynb` JSON structure. For each code cell:
- Runs Tree-sitter AST extraction on the cell source, targeting `function_definition` and `class_definition`.
- Falls back to storing the whole cell if no functions found and cell is under 800 chars.
- Language tag is `python_notebook` to distinguish from `.py` files.

---

**`extract_infrastructure_chunks(file, pr)`**

Bypasses Tree-sitter entirely. Scans the added code with `INFRA_SIGNAL_PATTERNS` — a dictionary of named regex patterns:

| Signal | Regex detects |
|---|---|
| `has_health_check` | `healthcheck`, `livenessProbe`, `readinessProbe` |
| `has_resource_limits` | `limits:` + `memory:` or `cpu:` |
| `has_secret_mgmt` | `secretKeyRef`, `vault.`, `aws_secretsmanager`, `sops` |
| `has_multi_stage_build` | `FROM ... AS ...` pattern |
| `has_nonroot_user` | `USER` directive not followed by `root` |
| `hardcoded_secret_detected` | credential variable = quoted string of 8+ chars |
| `root_container_detected` | `USER root` |
| `no_resource_limits` | absence of `has_resource_limits` |
| `no_health_check` | absence of `has_health_check` |

Returns a single chunk per file with the `signals` dict embedded as metadata.

---

**`extract_heuristic_chunks(file, pr)`**

Fallback for languages not supported by Tree-sitter (e.g. YAML, HCL in non-devops contexts). Splits added code on blank lines and keeps any block with 5+ non-empty lines.

---

**`strip_comments(code, language)`**

Removes comments using language-specific regex:
- Python: `#...`, `"""..."""`, `'''...'''`
- JS/TS/Solidity/Go/Rust/Java: `//...`, `/*...*/`
- Collapses 3+ consecutive blank lines to 2.

---

#### `pipeline/embedder.py`

**Module-level singletons** (initialised once at import, shared across all scans):

```python
_encoder = SentenceTransformer("all-MiniLM-L6-v2")
_chroma  = chromadb.PersistentClient(path="./chroma_data")
```

The encoder is 80MB, takes ~2s to load, so loading it once at startup is important.

---

**`embed_and_store(chunks, collection_name) → str`**

1. Creates/gets a ChromaDB collection named `collection_name` with cosine similarity.
2. Encodes all chunk texts in one batch (`batch_size=32`, `normalize_embeddings=True`).
3. Builds metadata dicts for each chunk. Infra chunks have their `signals` dict JSON-serialised as a string (ChromaDB metadata values must be scalars).
4. Calls `collection.add()` with documents, embeddings, metadata, and sequential IDs.

---

**`retrieve(collection_name, query, k) → list[tuple[str, dict, float]]`**

1. Encodes the query string with the same encoder.
2. Calls `collection.query()` asking for the top `min(k, collection.count())` results.
3. Returns `list of (document_text, metadata_dict, distance)` tuples. Distance is cosine distance (lower = more similar).

---

**`delete_collection(collection_name)`**

Silently deletes the collection. Called in the orchestrator's `finally` block. The `pass` in the except clause is intentional — if the collection already doesn't exist, that's fine.

---

#### `pipeline/evaluator.py`

**`merge_user_weights(config, weight_overrides) → RoleConfig`**

Returns a new `RoleConfig` with criterion weights overridden by the dict values. Uses `dataclasses.replace()` to produce new immutable objects rather than mutating the module-level config.

---

**`build_rag_query(config) → str`**

Constructs the query string used for vector retrieval. For each criterion, sorted by weight descending, appends its `rag_query_hint` string `max(1, weight // 3)` times. This causes the embedding search to be pulled more strongly toward concepts important to higher-weighted criteria.

Example for `backend` role: error handling (weight 9) → `rag_query_hint` repeated 3×; test signal (weight 6) → repeated 2×.

---

**`build_system_prompt(config, job_specific_text) → str`**

Assembles the LLM system prompt from:
1. `config.system_prompt_persona` — the evaluator identity
2. Numbered rubric list: `[weight/10] criterion label: description`
3. Optional `job_specific_text` injected as a clearly labelled section
4. Scoring rules (score based only on evidence; score 5 if insufficient; weighted average formula)
5. Exact JSON schema the LLM must return

---

**`build_user_message(top_k_results, config) → str`**

Groups retrieved chunks by PR number. For each PR, concatenates chunk entries separated by `---`. Infra chunks have their signals decoded and appended as `[Signals detected: ...]` and `[Missing: ...]` lines.

---

**`call_llm(system, user, model) → str`**

Dispatcher to `_call_ollama()` or `_call_groq()`.

- **`_call_ollama`**: HTTP POST to `{OLLAMA_BASE_URL}/api/chat` with `stream: false`, `temperature: 0.1`, `num_ctx: 8192`. Timeout 180s.
- **`_call_groq`**: Uses `openai.AsyncOpenAI` with `base_url` pointed at Groq's OpenAI-compatible endpoint. `temperature: 0.1`, `max_tokens: 2048`.

---

**`evaluate(collection_name, config, job_specific_text, model, rag_chunk_depth) → dict`**

Full evaluation flow:
1. Build RAG query → retrieve top K chunks
2. Build system prompt + user message
3. Attempt LLM call up to 3 times, stripping markdown fences, retrying with corrective prefix on failure
4. Validate JSON: check required keys, fill missing dimension keys with score 5 + "Insufficient evidence"
5. Run `run_special_flags()` and merge deterministic results into `role_specific_flags`, overwriting LLM output for those keys

---

**`run_special_flags(all_code, flag_names) → dict`**

Runs the regex checks registry against `all_code` (concatenated chunk text). Only returns flags that appear in `flag_names` (the role's `special_flags` list). Checks:

- `reentrancy_risk`: `.call{value` present AND no `nonReentrant`/`ReentrancyGuard`
- `integer_overflow_risk`: Solidity `<0.8` AND no `SafeMath`
- `missing_access_control`: sensitive function names AND no access modifier
- `hardcoded_address`, `selfdestruct_present`: direct keyword match
- `hardcoded_secret_detected`: credential variable = quoted string pattern
- `root_container_detected`: `USER root` in Dockerfile
- `lookahead_bias_detected`: `df.shift(-n)` or lookahead keywords in training context
- `no_vectorization_warning`: Python for-loop iterating over DataFrame rows

---

#### `pipeline/pdf_generator.py`

**`generate_pdf(scan_id, result, github_username, role) → str`**

Builds a multi-section A4 PDF in-memory using **ReportLab** :

| Section | Content |
|---|---|
| Cover | Title, username, role, date, overall score badge (green/amber/red), recommendation |
| Spider chart | ReportLab `SpiderChart` with dimension scores as data points |
| Score table | Criterion / Score / Evidence three-column table with alternating row shading |
| Security flags | Red-text bullet list, only rendered if any flag is `True` |
| PR evidence | Per-PR block: title, repo, summary paragraph, signal tags italic line |
| Recruiter summary | `recruiter_notes` paragraph |
| Methodology note | 7pt footnote explaining the pipeline |

Uploads the PDF buffer to Supabase Storage bucket `reports` as `reports/{scan_id}.pdf`. Returns a 24-hour signed URL.

---

### Tree-sitter Setup — `build_languages.py`

Run **once** after cloning the grammar repos:

```bash
python build_languages.py
```

This calls `Language.build_library("build/languages.so", [...])` to compile all grammar repos into a single shared library. The `.so` file is what `ast_extractor.py` loads at import time. You can delete the cloned grammar repos after this step.

On Windows, this produces `build/languages.dll` — not `.so`. If you see a load error, check the extension. The code in `ast_extractor.py` uses the path `"build/languages.so"` — if you're on Windows you may need to update this path to `"build/languages.dll"`.

---

## Frontend

The frontend is a **React 18** app built with **Vite**. Start with `npm run dev` (port 3000).

### Vite + React Setup

`vite.config.js` does one important thing beyond the default: it proxies all `/api/*` requests to `http://localhost:8000`. This means all `axios.get('/api/scans')` calls work identically in development (proxied) and production (real URL), with no code changes.

```js
server: {
  port: 3000,
  proxy: { '/api': 'http://localhost:8000' }
}
```

### Tailwind Design System

`tailwind.config.js` extends Tailwind with a `brand` color palette:

| Token | Value | Usage |
|---|---|---|
| `brand-dark` | `#060912` | Page background |
| `brand-card` | `#0d1220` | Card backgrounds |
| `brand-sidebar` | `#090e1a` | Sidebar background |
| `brand-border` | `#1e2a45` | Border color |
| `brand-blue` | `#3b82f6` | Primary accent |
| `brand-violet` | `#8b5cf6` | Gradient mid |
| `brand-pink` | `#ec4899` | Gradient end |
| `brand-text` | `#e2e8f0` | Body text |
| `brand-subtle` | `#64748b` | Secondary text |

Custom gradient utilities: `bg-gradient-brand`, `bg-gradient-hero`, `bg-gradient-card`.

Custom animations: `fade-up`, `fade-in`, `float`, `glow-pulse` — used on landing page elements.

---

### Entry Point — `main.jsx` / `App.jsx`

`main.jsx` mounts `<App />` into `#root` with `ReactDOM.createRoot`. No providers are needed at root level because Zustand stores don't require a Provider wrapper.

`App.jsx` sets up the router:

```
Route "/"          → <Landing />
Route "/login"     → <Auth />
Route "/dashboard" → <ProtectedRoute><Dashboard /></ProtectedRoute>
Route "*"          → <NotFound />
```

`<ToastContainer />` is rendered outside `<Routes>` so toast notifications appear on any page.

---

### Lib

#### `lib/supabaseClient.js`

Creates a single Supabase JS client using the **anon key** (safe to expose — restricted by RLS policies server-side). All frontend auth operations go through this client. Import it anywhere with `import { supabase } from '../lib/supabaseClient'`.

#### `lib/axios.js`

Creates an Axios instance with `baseURL` from `VITE_API_BASE_URL`. Attaches a request interceptor that reads the JWT from `authStore` and adds it as `Authorization: Bearer <token>` to every request. This means no API call anywhere in the app needs to manually handle auth headers.

```js
api.interceptors.request.use(config => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
```

Import as `import api from '../lib/axios'` — use this instance for all backend API calls.

---

### Stores (Zustand)

Zustand stores are plain JavaScript objects with setters. No Provider, no context, no boilerplate. Any component can read from any store by calling the hook at the top level.

#### `store/authStore.js`

```js
{ user: null, token: null, setUser, setToken, clearAuth }
```

`user` holds the Supabase user object. `token` holds the JWT string. `clearAuth()` nulls both on sign-out.

#### `store/scanStore.js`

The largest store — single source of truth for the entire Dashboard page.

```
Wizard inputs:    selectedRole, githubUsername, rubricWeights,
                  rubricTemplate, jobSpecificText, scanDepth,
                  excludedRepos, selectedModel, ragChunkDepth

Active scan:      scanId, scanStatus, currentStep, stepDetail,
                  progressPct, result

History:          scanHistory (array of scan summary objects)
```

`updateProgress(data)` is called by the polling hook every 2 seconds with the status endpoint response. `resetWizard()` returns the wizard to its initial state while keeping `scanHistory` intact.

#### `store/uiStore.js`

```js
{ sidebarOpen: true, toasts: [],
  toggleSidebar, addToast, removeToast }
```

`addToast({ message, type })` appends to the queue. `Toast.jsx` reads the queue and renders each notification. `removeToast(id)` clears individual toasts.

---

### Hooks

#### `hooks/useAuth.js`

Wraps Supabase Auth operations:

- **`login(email, password)`** — calls `supabase.auth.signInWithPassword`, stores JWT + user in `authStore`, then calls `GET /api/users/me` to get the app-level profile.
- **`register(email, password, name)`** — calls `supabase.auth.signUp`, then `POST /api/users/register` to create app-level rows.
- **`signOut()`** — calls `supabase.auth.signOut`, clears `authStore`, redirects to `/`.

#### `hooks/useScan.js`

Manages the full scan lifecycle:

- **`startScan()`** — builds the request body from `scanStore`, calls `POST /api/scans/create`, stores `scan_id`, starts polling interval.
- **`_startPolling(scanId)`** — `setInterval` at 2000ms calling `GET /api/scans/:id/status`. On `complete`: clears interval, calls `_fetchResult`. On `failed`: clears interval (error message already in `stepDetail`).
- **`_fetchResult(scanId)`** — calls `GET /api/scans/:id`, stores result JSON in `scanStore`, refreshes history list.
- **`downloadPdf()`** — calls `GET /api/scans/:id/pdf`, opens the signed URL in a new tab.
- **`loadHistoryScan(scanId)`** — loads a historical scan result from the sidebar into the active result view.
- **`stopPolling()`** — clears the interval ref. Call on component unmount to avoid memory leaks.

Demo user (`user.id === 'demo'`) bypasses all API calls — `startScan` just sets `scanStatus = 'complete'` immediately.

#### `hooks/useGithubPreview.js`

Debounces the GitHub username input at 600ms. On each debounce trigger, calls `GET /api/github/preview/:username` and stores the result for `GithubPreview.jsx` to render. Clears the preview if the input is empty. Handles 404 (invalid username) and rate limit (429) responses gracefully.

---

### Pages

#### `pages/Landing`

Static marketing page. Renders: `HeroSection`, `FeatureCards`, `PipelineFlow`, `D3Background`. No auth required. Has a "Get Started" CTA linking to `/login`.

#### `pages/Auth`

Split-screen login/register page. Left panel: `LoginForm` or `RegisterForm` (toggled by `isRegister` state). `DemoButton` is shown on the login panel — it injects the hardcoded `DEMO_RESULT` from `constants/demoData.js` directly into Zustand stores, bypassing all API calls. Demo sessions persist only for the browser session; no Supabase account is created.

#### `pages/Dashboard`

The main application shell. Renders `Sidebar` + a main content area. The content area is driven entirely by `scanStore` state — no router navigation between wizard states:

```
scanStatus === null && !selectedRole  →  <RolePicker />
scanStatus === null && selectedRole   →  <WizardShell />
scanStatus === 'queued'|'running'     →  <ProgressTimeline />
scanStatus === 'complete'             →  <ResultsShell />
scanStatus === 'failed'               →  error state with stepDetail message
```

---

### Components — Layout

**`ProtectedRoute`** — wraps children with an auth check. If `authStore.user` is null, redirects to `/login`. Used in `App.jsx` around `<Dashboard />`.

**`Sidebar`** — left panel. Shows scan history list from `scanStore.scanHistory`. Each item is clickable (calls `loadHistoryScan`). Shows a "New Analysis" button that calls `scanStore.resetWizard()`. Sign-out button calls `useAuth().signOut()`.

**`TopBar`** — minimal spacing header. Used for layout positioning.

---

### Components — Wizard

The wizard is a linear flow rendered inside `WizardShell`. Each step is a separate component. All bind to `scanStore` for reading and writing state.

| Component | What it does |
|---|---|
| `RolePicker` | 7 role cards. On click: stores role in `scanStore`, calls `GET /api/rubrics/template/:role` to pre-populate sliders |
| `WizardShell` | Chat-bubble layout wrapping all wizard steps |
| `GithubInput` | Text input bound to `scanStore.githubUsername` |
| `GithubPreview` | Renders avatar, PR count, top languages after `useGithubPreview` returns data |
| `RubricSliders` | One horizontal slider per criterion. Pre-populated from `rubricTemplate`. Writes to `scanStore.rubricWeights` on change |
| `JobSpecificInput` | Textarea for free-text company requirements |
| `ScanDepthPicker` | Three option buttons: Quick/Standard/Deep (5/15/30 PRs) |
| `ExclusionsInput` | Add/remove repo exclusion strings. Stored as array in `scanStore.excludedRepos` |
| `ModelPicker` | Two dropdowns: LLM model (Ollama/Groq) + RAG chunk depth (15/30/50) |
| `AnalyzeButton` | Final step. Contains `ModelPicker` above it. On click: calls `useScan().startScan()` |

---

### Components — Progress

**`ProgressTimeline`** — vertical 5-step tracker. Steps: GitHub Fetch → AST Parsing → Embedding → Evaluating → Generating PDF. Each step reads from `scanStore.currentStep` to determine done/active/pending state.

**`StepItem`** — renders one step with a circle indicator (green check / spinning ring / gray dot) and a label.

**`LiveCounter`** — displays `scanStore.stepDetail` text, which is the human-readable status string updated by the backend after each sub-step.

---

### Components — Results

**`ResultsShell`** — orchestrator. Renders all sub-components in order, passes `scanStore.result` down as props.

**`CandidateHeader`** — avatar (fetched from GitHub), candidate username, overall score in an SVG circle ring. Ring color: green ≥ 70, amber ≥ 50, red < 50.

**`RadarChart`** — D3 spider chart. Axes are the dimension keys from the result JSON. Polygon filled with semi-transparent brand color. Re-renders on `result` prop change.

**`ScoreTable`** — table rows for each criterion: criterion label / score (n/10) / LLM reasoning text.

**`EvidenceCards`** — cards for each entry in `result.top_prs`. Shows PR number, title, repo, summary, and signal tags as `Badge` components.

**`SecurityBanner`** — only renders if any `role_specific_flags` value is `true`. Shows a red banner listing each triggered flag. Always appears regardless of overall score.

**`ActionBar`** — Download PDF button (calls `useScan().downloadPdf()`) + New Analysis button (calls `scanStore.resetWizard()`).

---

### Components — Shared

Reusable primitives used across the app:

| Component | Props | Variants |
|---|---|---|
| `Button` | `variant`, `size`, `disabled`, `loading`, `onClick` | primary, secondary, danger, ghost |
| `Input` | `label`, `error`, `...htmlProps` | labeled with error state |
| `Card` | `className`, `children` | rounded dark container |
| `Badge` | `variant`, `children` | green, amber, red, gray, blue pill |
| `Spinner` | `size` | sm (16px), md (24px), lg (40px) |
| `Toast` | rendered by `ToastContainer` from `uiStore.toasts` | success, error, info |
| `Modal` | `open`, `onClose`, `title`, `children` | backdrop + centered dialog |

---

### Constants

**`constants/roles.js`** — `ROLES` array used by `RolePicker.jsx`. Each entry:
```js
{ key: "backend", label: "Backend Engineering", icon: "🖥", description: "..." }
```

**`constants/demoData.js`** — `DEMO_RESULT` constant. A full, hardcoded scan result JSON for the demo mode. Includes all required keys: `overall_score`, `dimensions`, `top_prs`, `hire_recommendation`, `recruiter_notes`, `role_specific_flags`. Update this if you change the result schema so the demo stays representative.

---

## API Reference

All endpoints require `Authorization: Bearer <supabase_jwt>` except `GET /health`.

```
GET  /health                        → { status: "ok" }

POST /api/users/register            body: { name, company_name? }
GET  /api/users/me                  → user profile

GET  /api/github/preview/:username  → profile card + viable flag

GET  /api/rubrics/template/:role    → rubric with merged user overrides
GET  /api/rubrics/company           → raw weight override dict
PUT  /api/rubrics/company           body: { weight_overrides: { key: int } }

POST /api/scans/create              body: CreateScanBody → { scan_id, status }
GET  /api/scans/:id/status          → { status, current_step, step_detail, progress_pct }
GET  /api/scans/:id                 → full scan record (only when status=complete)
GET  /api/scans/:id/pdf             → { url: signed_24h_url }
GET  /api/scans                     → last 30 scans (summary fields only)
DELETE /api/scans/:id               → { status: "deleted" }
```

---

## Data Flow — End to End

```
1. Recruiter types GitHub username
   → useGithubPreview debounces 600ms
   → GET /api/github/preview/:username
   → GithubPreview renders avatar + PR count

2. Recruiter clicks role card
   → GET /api/rubrics/template/:role
   → scanStore.rubricTemplate populated
   → RubricSliders pre-populated

3. Recruiter adjusts settings → clicks Analyze
   → useScan.startScan()
   → POST /api/scans/create
   ← { scan_id }
   → poll interval starts (2s)

4. Server: run_pipeline() background task
   → fetch_prs()         (GitHub API)
   → extract_chunks()    (Tree-sitter)
   → embed_and_store()   (all-MiniLM → ChromaDB)
   → evaluate()          (ChromaDB → LLM → JSON)
   → generate_pdf()      (ReportLab → Supabase Storage)
   → DB updated: status=complete, result={...}, pdf_url=...

5. Frontend poll hits status=complete
   → clearInterval
   → GET /api/scans/:id
   → scanStore.result = result JSON
   → Dashboard renders ResultsShell

6. Recruiter clicks Download PDF
   → GET /api/scans/:id/pdf
   ← { url: signed_url }
   → window.open(url, '_blank')
```

---

## Adding a New Role

1. Open `backend/pipeline/role_config.py`
2. Add a new entry to `ROLE_CONFIGS`:

```python
"my_role": RoleConfig(
    role="my_role",
    display_name="My Role Title",
    file_extensions=[".py", ".go"],
    path_patterns=["api/", "services/"],
    min_additions=10,
    parser_language="python",
    target_node_types=["function_definition", "class_definition"],
    extract_mode="ast",
    criteria=[
        CriterionConfig(
            key="my_criterion",
            label="My Criterion Label",
            description="What the LLM should look for.",
            default_weight=8,
            rag_query_hint="relevant search terms for this criterion"
        ),
    ],
    system_prompt_persona="You are a Senior Engineer evaluating...",
    special_flags=[]
),
```

3. Open `frontend/src/constants/roles.js` and add a display entry:

```js
{ key: "my_role", label: "My Role Title", icon: "⚡", description: "..." }
```

4. Add the role key to the validation list in `routers/scans.py`:

```python
if body.role not in ["backend", "frontend", ..., "my_role"]:
```

No other files need to change.

---

## Running in Production

### Backend

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1
```

Use `--workers 1` — the `asyncio.Lock()` for Ollama is process-local. Multiple workers would each create their own lock and could conflict on the single Ollama instance. For concurrent scan support, replace `BackgroundTasks` with **Celery + Redis** and move the lock to Redis.

Set `FRONTEND_URL` to your production domain in `.env`.

### Frontend

```bash
npm run build
# Serves static files from dist/ — deploy to Vercel, Netlify, or any static host
```

Update `VITE_API_BASE_URL` to your production backend URL. Ensure CORS allows your production frontend domain.

### Supabase

Create three tables with appropriate columns and enable RLS on all three. Set `auth.uid()` RLS policies so users can only access their own rows. Create a `reports` Storage bucket (private, not public).
