from fastapi import APIRouter, HTTPException, Depends
from auth import get_current_user
from config import settings
import httpx, asyncio, re

router = APIRouter()

@router.get("/preview/{username}")
async def github_preview(username: str, user = Depends(get_current_user)):
    """
    Fast preview endpoint called when recruiter types a GitHub username.
    Returns: avatar, name, repo count, top languages, merged PR count.
    Also returns 'viable: bool' — false means no merged PRs exist,
    frontend should block the Analyze button and show a warning.
    """
    # Clean input — handle full URLs like github.com/torvalds
    username = username.strip().rstrip("/")
    if "github.com/" in username:
        username = username.split("github.com/")[-1].strip("/")
    # Remove @ prefix if someone types @username
    username = username.lstrip("@")

    headers = {
        "Authorization": f"token {settings.GITHUB_PAT}",
        "Accept": "application/vnd.github.v3+json"
    }

    async with httpx.AsyncClient(timeout=15) as client:
        # Fire user profile and repos requests in parallel
        user_task  = client.get(
            f"https://api.github.com/users/{username}",
            headers=headers)
        repos_task = client.get(
            f"https://api.github.com/users/{username}/repos"
            f"?sort=pushed&per_page=20",
            headers=headers)
        
        user_resp, repos_resp = await asyncio.gather(user_task, repos_task)

    if user_resp.status_code == 404:
        raise HTTPException(status_code=404, detail="GitHub user not found")
    if user_resp.status_code == 403:
        raise HTTPException(status_code=429,
            detail="GitHub API rate limit hit. Add a GitHub PAT in settings.")

    user_data  = user_resp.json()
    repos_data = repos_resp.json() if repos_resp.status_code == 200 else []

    # Count languages across repos
    lang_counts: dict = {}
    for repo in repos_data:
        lang = repo.get("language")
        if lang:
            lang_counts[lang] = lang_counts.get(lang, 0) + 1
    top_languages = sorted(lang_counts, key=lang_counts.get,
                           reverse=True)[:5]

    # Quick check for merged PRs — tells us if analysis is possible
    async with httpx.AsyncClient(timeout=10) as client:
        pr_resp = await client.get(
            "https://api.github.com/search/issues",
            params={
                "q": f"author:{username} type:pr is:merged is:public",
                "per_page": 1
            },
            headers=headers
        )
    
    merged_pr_count = 0
    if pr_resp.status_code == 200:
        merged_pr_count = pr_resp.json().get("total_count", 0)

    return {
        "username":         username,
        "name":             user_data.get("name") or username,
        "avatar_url":       user_data["avatar_url"],
        "public_repos":     user_data.get("public_repos", 0),
        "followers":        user_data.get("followers", 0),
        "top_languages":    top_languages,
        "merged_pr_count":  merged_pr_count,
        "viable":           merged_pr_count > 0,
        # Frontend disables Analyze button and shows warning if False
    }