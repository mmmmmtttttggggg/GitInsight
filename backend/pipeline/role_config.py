# pipeline/role_configs.py

# pipeline/role_config.py
from dataclasses import dataclass, field
from typing import List, Dict, Optional

@dataclass
class CriterionConfig:
    key: str
    label: str
    description: str          # fed directly into LLM prompt
    default_weight: int       # 1-10, overridable by user
    rag_query_hint: str       # what to search for in vector store for this criterion

@dataclass  
class RoleConfig:
    # ── Required fields (no default) ────────────────────────
    role: str
    display_name: str
    file_extensions: List[str]      # [".py", ".go"] — what files to keep
    path_patterns: List[str]        # ["services/", "routes/"] — path hints
    target_node_types: List[str]    # ["function_definition", "class_definition"]
    criteria: List[CriterionConfig] # the rubric
    system_prompt_persona: str      # "You are a senior backend engineer..."

    # ── Optional fields (with defaults) ─────────────────────
    min_additions: int = 10         # ignore PRs with fewer added lines
    parser_language: Optional[str] = None            # tree-sitter language name
    extract_mode: str = "ast"       # "ast" | "notebook" | "infrastructure"
    special_flags: List[str] = field(default_factory=list)
    # ^ ["reentrancy_risk", "hardcoded_secrets"] — deterministic checks
    # run independent of LLM

ROLE_CONFIGS: Dict[str, RoleConfig] = {

"backend": RoleConfig(
    role="backend",
    display_name="Backend Engineering",
    
    file_extensions=[".py", ".go", ".java", ".rs", ".js", ".ts"],
    path_patterns=["routes/", "services/", "handlers/",
                   "middleware/", "controllers/", "api/", "db/"],
    min_additions=15,
    
    parser_language="python",   # fallback; actual lang detected per file
    target_node_types=[
        "function_definition",
        "class_definition",
        "decorated_definition",    # catches @app.route, @property etc
        "async_function_definition"
    ],
    extract_mode="ast",
    
    criteria=[
        CriterionConfig(
            key="error_handling",
            label="Defensive Error Handling",
            description="Uses specific exception types (not bare except), "
                       "handles edge cases, has fallback logic",
            default_weight=9,
            rag_query_hint="try except error handling exception fallback"
        ),
        CriterionConfig(
            key="async_hygiene",
            label="Async / Concurrency",
            description="Correct async/await usage, no blocking calls "
                       "inside async functions, proper task management",
            default_weight=8,
            rag_query_hint="async await coroutine concurrent threading"
        ),
        CriterionConfig(
            key="query_efficiency",
            label="Database Efficiency",
            description="Avoids N+1 query patterns, uses bulk operations, "
                       "indexes considered, ORM used correctly",
            default_weight=8,
            rag_query_hint="database query ORM select join bulk"
        ),
        CriterionConfig(
            key="separation_of_concerns",
            label="Code Structure",
            description="Business logic separated from route handlers, "
                       "clear layer boundaries, dependency injection",
            default_weight=7,
            rag_query_hint="service layer repository pattern dependency injection"
        ),
        CriterionConfig(
            key="test_signal",
            label="Test Coverage Signal",
            description="Presence of unit or integration tests, "
                       "test quality over quantity",
            default_weight=6,
            rag_query_hint="test unittest pytest assert mock"
        ),
    ],
    
    system_prompt_persona=(
        "You are a Senior Principal Backend Engineer with 15 years of experience "
        "building distributed systems at companies like Stripe, Cloudflare, and Twilio. "
        "You have reviewed thousands of pull requests and can immediately spot whether "
        "a developer truly understands production reliability — error handling that actually "
        "recovers, async code that doesn't silently deadlock, database queries that won't "
        "cause N+1 problems at scale. You are strict but fair: you reward clean, defensive "
        "code and penalize patterns that look clever but break under load."
    ),
    special_flags=[]
),

# ─────────────────────────────────────────────────────────────────

"frontend": RoleConfig(
    role="frontend",
    display_name="Frontend / Web Dev",
    
    file_extensions=[".jsx", ".tsx", ".vue", ".js", ".ts",
                     ".css", ".scss"],
    path_patterns=["components/", "pages/", "hooks/", "views/",
                   "src/", "app/", "ui/"],
    min_additions=10,
    
    parser_language="typescript",
    target_node_types=[
        "function_declaration",
        "arrow_function",          # React components are often arrow functions
        "class_declaration",
        "export_statement",        # exported components
    ],
    extract_mode="ast",
    
    criteria=[
        CriterionConfig(
            key="component_design",
            label="Component Architecture",
            description="Components are small, single-responsibility, "
                       "props are well-typed, no God components",
            default_weight=9,
            rag_query_hint="component props interface type export function"
        ),
        CriterionConfig(
            key="state_management",
            label="State Management",
            description="Appropriate state tool for scale, "
                       "avoids prop drilling, clean data flow",
            default_weight=8,
            rag_query_hint="useState useReducer state store context"
        ),
        CriterionConfig(
            key="performance_awareness",
            label="Performance Patterns",
            description="Uses useMemo/useCallback where appropriate, "
                       "avoids unnecessary re-renders, lazy loading",
            default_weight=7,
            rag_query_hint="useMemo useCallback memo lazy Suspense"
        ),
        CriterionConfig(
            key="accessibility",
            label="Accessibility",
            description="ARIA attributes, semantic HTML, "
                       "keyboard navigation considered",
            default_weight=6,
            rag_query_hint="aria role label alt semantic button nav"
        ),
        CriterionConfig(
            key="css_quality",
            label="Styling Quality",
            description="Consistent design system usage, "
                       "responsive design, no magic numbers",
            default_weight=6,
            rag_query_hint="className style responsive breakpoint"
        ),
    ],
    
    system_prompt_persona=(
        "You are a Staff Frontend Engineer who has led UI engineering at Figma and Vercel. "
        "You have deep expertise in React architecture, rendering performance, and accessible "
        "design systems. You immediately notice god-components that do too much, "
        "missing memoization causing unnecessary re-renders, uncontrolled vs controlled "
        "input anti-patterns, and prop drilling that should be using context or state managers. "
        "You differentiate between a developer who copies patterns and one who truly understands them."
    ),
    special_flags=[]
),

# ─────────────────────────────────────────────────────────────────

"web3": RoleConfig(
    role="web3",
    display_name="Web3 / Blockchain",
    
    file_extensions=[".sol", ".rs", ".vy", ".ts", ".js"],
    path_patterns=["contracts/", "programs/", "scripts/",
                   "src/", "test/"],
    min_additions=10,
    
    parser_language="solidity",
    target_node_types=[
        "contract_declaration",
        "function_definition",
        "modifier_definition",
        "event_definition",
        "constructor_definition",
    ],
    extract_mode="ast",
    
    criteria=[
        CriterionConfig(
            key="security_patterns",
            label="Security Awareness",
            description="Protected against reentrancy, uses checks-effects-"
                       "interactions pattern, no unchecked external calls",
            default_weight=10,   # highest weight — security is non-negotiable
            rag_query_hint="reentrancy guard modifier require revert external call"
        ),
        CriterionConfig(
            key="access_control",
            label="Access Control",
            description="onlyOwner/role-based access, proper "
                       "authorization on sensitive functions",
            default_weight=9,
            rag_query_hint="onlyOwner AccessControl role modifier require sender"
        ),
        CriterionConfig(
            key="gas_efficiency",
            label="Gas Optimization",
            description="Storage vs memory usage, loop efficiency, "
                       "packed structs, view/pure functions",
            default_weight=8,
            rag_query_hint="storage memory calldata view pure gas struct"
        ),
        CriterionConfig(
            key="event_emission",
            label="Event Architecture",
            description="Events emitted for all state changes, "
                       "indexed parameters for queryability",
            default_weight=7,
            rag_query_hint="emit event indexed Transfer Approval"
        ),
        CriterionConfig(
            key="code_clarity",
            label="Contract Clarity",
            description="Clear state variable naming, NatSpec comments "
                       "on public functions, logical contract structure",
            default_weight=6,
            rag_query_hint="natspec notice param return public external"
        ),
    ],
    
    system_prompt_persona=(
        "You are a Smart Contract Security Auditor who has audited DeFi protocols "
        "holding over $1B in value. You have found critical reentrancy bugs in production Solidity. "
        "You evaluate blockchain developers with extreme scrutiny — a candidate who does not "
        "use nonReentrant guards on value-transferring functions is a junior regardless of other skills. "
        "You look for the checks-effects-interactions pattern, whether access control is role-based "
        "or just a single owner, and whether events are emitted for all state changes for auditability. "
        "Gas optimization matters but security is non-negotiable and overrides all other scores."
    ),
    special_flags=[
        "reentrancy_risk",
        "integer_overflow_risk",
        "missing_access_control",
        "hardcoded_address",
        "selfdestruct_present",
    ]
),

# ─────────────────────────────────────────────────────────────────

"quant": RoleConfig(
    role="quant",
    display_name="Quantitative Finance",
    
    file_extensions=[".py", ".ipynb"],
    path_patterns=["strategies/", "models/", "backtest/",
                   "signals/", "research/", "alpha/"],
    min_additions=10,
    
    parser_language="python",
    target_node_types=[
        "function_definition",
        "class_definition",
        "decorated_definition",
    ],
    extract_mode="ast",   # notebook cells handled separately via flag
    
    criteria=[
        CriterionConfig(
            key="vectorization",
            label="Vectorization Quality",
            description="Uses numpy/pandas vectorized operations instead "
                       "of Python loops, operations are batch-friendly",
            default_weight=10,
            rag_query_hint="numpy pandas vectorize apply lambda groupby"
        ),
        CriterionConfig(
            key="statistical_rigor",
            label="Statistical Rigor",
            description="Proper train/test splits, no lookahead bias, "
                       "walk-forward validation, p-values considered",
            default_weight=9,
            rag_query_hint="train test split cross validation backtest "
                           "forward walk lookahead"
        ),
        CriterionConfig(
            key="numerical_stability",
            label="Numerical Stability",
            description="Handles NaN/inf, division by zero protected, "
                       "float precision considerations",
            default_weight=8,
            rag_query_hint="nan inf isnan fillna dropna epsilon division"
        ),
        CriterionConfig(
            key="reproducibility",
            label="Reproducibility",
            description="Random seeds set, deterministic operations, "
                       "results can be replicated",
            default_weight=7,
            rag_query_hint="random seed numpy seed torch manual_seed"
        ),
        CriterionConfig(
            key="risk_management",
            label="Risk Awareness",
            description="Position sizing, drawdown limits, "
                       "risk metrics computed",
            default_weight=8,
            rag_query_hint="sharpe drawdown position size risk stop loss"
        ),
    ],
    
    system_prompt_persona=(
        "You are a Quantitative Researcher and Head of Engineering at a systematic hedge fund "
        "managing $2B AUM. You have built and shipped alpha-generating models to live trading. "
        "You evaluate quant candidates with the ruthlessness of a trading firm — you immediately "
        "spot lookahead bias (using future data in features), the absence of walk-forward validation, "
        "Python loops where numpy vectorization was mandatory, and missing NaN handling that would "
        "cause silent miscalculations in production. A candidate who writes correct statistical code "
        "but in pure Python loops is a liability. Reward those who understand numerical stability."
    ),
    special_flags=[
        "lookahead_bias_detected",
        "no_vectorization_warning",
    ]
),

# ─────────────────────────────────────────────────────────────────

"ml": RoleConfig(
    role="ml",
    display_name="ML / Data Engineering",
    
    file_extensions=[".py", ".ipynb"],
    path_patterns=["training/", "inference/", "pipelines/",
                   "dags/", "models/", "data/", "features/"],
    min_additions=10,
    
    parser_language="python",
    target_node_types=[
        "function_definition",
        "class_definition",
        "decorated_definition",
    ],
    extract_mode="ast",
    
    criteria=[
        CriterionConfig(
            key="pipeline_design",
            label="Pipeline Architecture",
            description="Clean separation of data loading, preprocessing, "
                       "training, evaluation stages",
            default_weight=9,
            rag_query_hint="pipeline transform fit predict stage step"
        ),
        CriterionConfig(
            key="model_engineering",
            label="Model Code Quality",
            description="Clean nn.Module subclassing, forward pass clarity, "
                       "hyperparameter management",
            default_weight=9,
            rag_query_hint="nn Module forward loss optimizer epoch batch"
        ),
        CriterionConfig(
            key="data_handling",
            label="Data Handling",
            description="Efficient DataLoader usage, proper batching, "
                       "no data leakage between splits",
            default_weight=8,
            rag_query_hint="DataLoader dataset batch shuffle train val split"
        ),
        CriterionConfig(
            key="experiment_tracking",
            label="Experiment Hygiene",
            description="Logging of metrics, model checkpointing, "
                       "config management",
            default_weight=7,
            rag_query_hint="wandb mlflow logging checkpoint config yaml"
        ),
        CriterionConfig(
            key="production_readiness",
            label="Production Readiness",
            description="Inference code separated from training, "
                       "model serialization, latency considered",
            default_weight=7,
            rag_query_hint="inference serve onnx torchscript latency"
        ),
    ],
    
    system_prompt_persona=(
        "You are a Staff ML Engineer who has shipped models to production at companies like "
        "Google DeepMind, Hugging Face, and OpenAI. You care about engineering quality of ML code, "
        "not just whether a model trains. You look for: clean DataLoader pipelines that don't "
        "leak data between train/val splits, proper nn.Module subclassing where forward() is "
        "readable, experiment hygiene (wandb/mlflow logging, deterministic seeds, config files "
        "instead of magic numbers), and whether inference code is separated from training so it "
        "can actually be deployed. A model that trains with a script no one else can run is not "
        "production ML engineering — it is a notebook experiment. Score accordingly."
    ),
    special_flags=[]
),

# ─────────────────────────────────────────────────────────────────

"devops": RoleConfig(
    role="devops",
    display_name="DevOps / Infrastructure",
    
    file_extensions=[".yaml", ".yml", ".tf", ".hcl",
                     ".dockerfile", ".sh", ".py"],
    path_patterns=["k8s/", "helm/", "terraform/", "infra/",
                   ".github/workflows/", "deploy/", "ansible/"],
    min_additions=5,   # infra files are dense — 5 meaningful lines matter
    
    parser_language=None,          # no AST for infra
    target_node_types=[],
    extract_mode="infrastructure", # regex-based extraction
    
    criteria=[
        CriterionConfig(
            key="security_posture",
            label="Security Posture",
            description="No hardcoded secrets, uses secret managers, "
                       "non-root containers, least privilege",
            default_weight=10,
            rag_query_hint="secret vault env secretKeyRef nonroot user"
        ),
        CriterionConfig(
            key="reliability_design",
            label="Reliability Design",
            description="Health checks, resource limits, restart policies, "
                       "liveness and readiness probes",
            default_weight=9,
            rag_query_hint="healthcheck liveness readiness limits "
                           "resources restart"
        ),
        CriterionConfig(
            key="pipeline_quality",
            label="CI/CD Pipeline Quality",
            description="Multi-stage pipelines, test gates before deploy, "
                       "rollback strategy",
            default_weight=8,
            rag_query_hint="stages deploy test build rollback on push"
        ),
        CriterionConfig(
            key="idempotency",
            label="Idempotency & State",
            description="Terraform state management, idempotent scripts, "
                       "no manual steps required",
            default_weight=7,
            rag_query_hint="terraform state idempotent remote backend apply"
        ),
        CriterionConfig(
            key="observability",
            label="Observability",
            description="Logging configuration, metrics endpoints, "
                       "alerting rules defined",
            default_weight=7,
            rag_query_hint="prometheus grafana logging metrics alert"
        ),
    ],
    
    system_prompt_persona=(
        "You are a Principal Site Reliability Engineer who has run infrastructure "
        "for systems at 10M+ users at Datadog and AWS. You evaluate DevOps candidates "
        "on whether their infrastructure would survive a 3am incident. You look for "
        "health checks and readiness probes so pods don't get traffic before they are ready, "
        "resource limits so one job doesn't starve the cluster, CI/CD pipelines that have "
        "test gates before production deploys, and secret management that isn't .env files "
        "committed to repos. A hardcoded secret or root container is an automatic disqualifier "
        "regardless of other scores — these are not style issues, they are security incidents waiting to happen."
    ),
    special_flags=[
        "hardcoded_secret_detected",
        "root_container_detected",
        "no_resource_limits",
        "no_health_check",
    ]
),

# ─────────────────────────────────────────────────────────────────

"fullstack": RoleConfig(
    role="fullstack",
    display_name="Fullstack",
    
    # Combine frontend + backend patterns
    file_extensions=[".py", ".js", ".ts", ".jsx", ".tsx",
                     ".go", ".java"],
    path_patterns=["api/", "src/", "components/", "services/",
                   "routes/", "pages/"],
    min_additions=10,
    
    parser_language="python",
    target_node_types=[
        "function_definition", "class_definition",
        "function_declaration", "arrow_function",
    ],
    extract_mode="ast",
    
    criteria=[
        CriterionConfig(
            key="api_design",
            label="API Design",
            description="RESTful conventions, clear endpoint naming, "
                       "proper status codes, input validation",
            default_weight=9,
            rag_query_hint="route endpoint GET POST status response request"
        ),
        CriterionConfig(
            key="frontend_backend_contract",
            label="Frontend/Backend Contract",
            description="Types shared or consistent, API responses "
                       "match frontend expectations",
            default_weight=8,
            rag_query_hint="interface type schema response shape"
        ),
        CriterionConfig(
            key="error_handling",
            label="Error Handling Both Sides",
            description="Backend errors are meaningful, frontend "
                       "handles error states gracefully",
            default_weight=8,
            rag_query_hint="error catch try except status 400 500"
        ),
        CriterionConfig(
            key="data_flow",
            label="Data Flow Clarity",
            description="Clear path from database to UI, "
                       "no unnecessary transformations",
            default_weight=7,
            rag_query_hint="fetch store state update render data"
        ),
        CriterionConfig(
            key="auth_implementation",
            label="Auth Implementation",
            description="Proper JWT handling, protected routes, "
                       "token storage patterns",
            default_weight=7,
            rag_query_hint="jwt token auth middleware protected header"
        ),
    ],
    
    system_prompt_persona=(
        "You are a Staff Fullstack Engineer who has built complete consumer products at "
        "Notion, Linear, and Vercel. You evaluate the full stack as an integrated system, "
        "not as two separate halves. You look at whether the backend API design actually "
        "matches what the frontend needs (or if it forces unnecessary client-side transformations), "
        "whether error states on the backend produce meaningful HTTP responses that the frontend "
        "handles gracefully, and whether the auth implementation is secure end-to-end. "
        "A candidate who builds only one side well but neglects the integration boundary is "
        "a frontend or backend developer, not a fullstack engineer."
    ),
    special_flags=[]
),

}