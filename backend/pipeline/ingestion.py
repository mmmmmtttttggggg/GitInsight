# pipeline/ingestion.py
import httpx, asyncio, re
from pipeline.role_config import RoleConfig

ALWAYS_EXCLUDE_PATTERNS = [
    r"node_modules/", r"vendor/", r"\.min\.js$",
    r"package-lock\.json$", r"yarn\.lock$", r"poetry\.lock$",
    r"\.lock$", r"dist/", r"build/", r"__pycache__/",
    r"\.png$", r"\.jpg$", r"\.svg$", r"\.csv$", r"\.parquet$",
]

async def fetch_prs(username: str, config: RoleConfig,
                    depth: int, pat: str,
                    excluded_repos: list = []) -> list:
    headers = {
        "Authorization": f"token {pat}",
        "Accept": "application/vnd.github.v3+json"
    }
    
    async with httpx.AsyncClient(timeout=60) as client:
        # Search merged PRs — fetch 4x more than we need because many
        # get filtered out by role-specific file extension matching
        search = await client.get(
            "https://api.github.com/search/issues",
            params={
                "q": f"author:{username} type:pr is:merged is:public",
                "sort": "updated",
                "order": "desc",
                "per_page": min(depth * 4, 100)
            },
            headers=headers
        )
        if search.status_code == 403:
            raise ValueError(
                "GitHub API rate limit exceeded. "
                "Add your own GitHub PAT in the scan settings for higher limits."
            )
        if search.status_code == 422:
            raise ValueError(
                f"GitHub user '@{username}' not found or has no public activity."
            )
        search.raise_for_status()
        items = search.json().get("items", [])

    results = []
    async with httpx.AsyncClient(timeout=60) as client:
        for item in items:
            if len(results) >= depth:
                break

            # Parse repo owner/name from PR URL
            url_parts = item["pull_request"]["url"].split("/")
            # URL: https://api.github.com/repos/owner/repo/pulls/number
            owner  = url_parts[-4]
            repo   = url_parts[-3]
            pr_num = url_parts[-1]

            # Skip excluded repos (e.g. user listed them in the wizard)
            full_repo = f"{owner}/{repo}"
            if full_repo in excluded_repos:
                continue
            files_resp = await client.get(
                f"https://api.github.com/repos/{owner}/{repo}"
                f"/pulls/{pr_num}/files",
                headers=headers
            )
            if files_resp.status_code != 200:
                continue

            files = files_resp.json()

            # ── Role-specific file filtering ──────────────────
            relevant = []
            for f in files:
                fname = f["filename"]

                # Always exclude junk
                if any(re.search(p, fname) for p in ALWAYS_EXCLUDE_PATTERNS):
                    continue

                # No patch = binary file or rename only
                if "patch" not in f:
                    continue

                # Check extension matches role
                ext_match = any(
                    fname.endswith(ext)
                    for ext in config.file_extensions
                )
                
                # Check path matches role (looser — bonus signal)
                path_match = any(
                    pattern in fname
                    for pattern in config.path_patterns
                )

                # Keep if extension matches OR path matches
                # (path match alone catches files without clear extensions
                #  like Dockerfiles)
                if not (ext_match or path_match):
                    continue

                relevant.append({
                    "filename": fname,
                    "patch": f["patch"],
                    "additions": f["additions"],
                    "deletions": f["deletions"],
                    "language": detect_language(fname),
                })

            # Skip PR if nothing relevant survived
            if not relevant:
                continue

            # Skip trivially small PRs
            total_additions = sum(f["additions"] for f in relevant)
            if total_additions < config.min_additions:
                continue

            # Skip trivial commit messages
            if is_trivial_commit(item["title"]):
                continue

            results.append({
                "pr_number": item["number"],
                "title": item["title"],
                "body": (item.get("body") or "")[:400],
                "repo": f"{owner}/{repo}",
                "created_at": item["created_at"],
                "files": relevant,
                "total_additions": total_additions,
            })

    return results


TRIVIAL_PATTERNS = [
    r"^fix typo", r"^bump version", r"^update readme",
    r"^merge (branch|pull)", r"^\bwip\b", r"^minor ",
    r"^formatting", r"^lint", r"^update (changelog|deps)",
]

def is_trivial_commit(title: str) -> bool:
    t = title.lower().strip()
    return any(re.match(p, t) for p in TRIVIAL_PATTERNS)

def detect_language(filename: str) -> str:
    ext_map = {
        ".py": "python", ".js": "javascript", ".jsx": "javascript",
        ".ts": "typescript", ".tsx": "typescript", ".go": "go",
        ".rs": "rust", ".sol": "solidity", ".java": "java",
        ".ipynb": "notebook", ".yaml": "yaml", ".yml": "yaml",
        ".tf": "terraform", ".hcl": "terraform",
    }
    for ext, lang in ext_map.items():
        if filename.endswith(ext):
            return lang
    if "Dockerfile" in filename:
        return "dockerfile"
    return "unknown"