from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, Literal
from database import supabase
from auth import get_current_user
from pipeline.orchestrator import run_pipeline
import uuid
from datetime import datetime

router = APIRouter()

class CreateScanBody(BaseModel):
    github_username:   str
    role:              str
    scan_depth:        Literal["quick", "standard", "deep"] = "standard"
    rubric_weights:    dict = {}       # optional: {"error_handling": 9}
    job_specific_text: str = ""        # optional: free text injected to prompt
    excluded_repos:    list[str] = []  # optional: ["username/repo"]
    github_pat:        str = ""        # optional: user's own PAT for higher limits
    provider:          Literal["ollama", "groq", "gemini"] = "ollama"
    selected_model:    str = "llama-3.3-70b-versatile"
    custom_api_key:    str = ""        # optional: BYOK
    rag_chunk_depth:   Literal[50, 150, 500] = 150


@router.post("/create")
async def create_scan(
    body: CreateScanBody,
    background_tasks: BackgroundTasks,
    user = Depends(get_current_user)
):
    """
    Creates a scan record immediately and fires the pipeline
    as a background task. Returns scan_id right away so frontend
    can start polling for status.
    """
    if body.role not in ["backend", "frontend", "web3",
                          "quant", "ml", "devops", "fullstack"]:
        raise HTTPException(status_code=400,
            detail=f"Invalid role: {body.role}")

    scan_id = str(uuid.uuid4())
    config_dict = body.dict()
    config_dict["user_id"] = user.id

    supabase.table("scans").insert({
        "id":              scan_id,
        "user_id":         user.id,
        "github_username": body.github_username,
        "role":            body.role,
        "status":          "queued",
        "current_step":    "queued",
        "step_detail":     "Waiting to start...",
        "progress_pct":    0,
        "config":          config_dict,
        "created_at":      datetime.utcnow().isoformat(),
    }).execute()

    # Fire background job — returns immediately to frontend
    background_tasks.add_task(run_pipeline, scan_id, config_dict, user.id)

    return {"scan_id": scan_id, "status": "queued"}


@router.get("/{scan_id}/status")
async def get_scan_status(scan_id: str, user = Depends(get_current_user)):
    """
    Lightweight polling endpoint. Frontend calls this every 2 seconds.
    Returns only status fields, not the full result.
    """
    result = supabase.table("scans")\
        .select("status, current_step, step_detail, progress_pct")\
        .eq("id", scan_id)\
        .eq("user_id", user.id)\
        .execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Scan not found")

    return result.data[0]


@router.get("/{scan_id}")
async def get_scan_result(scan_id: str, user = Depends(get_current_user)):
    """
    Returns the full scan record including the LLM result JSON.
    Frontend calls this once when status becomes 'complete'.
    """
    result = supabase.table("scans")\
        .select("*")\
        .eq("id", scan_id)\
        .eq("user_id", user.id)\
        .execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Scan not found")

    scan = result.data[0]
    if scan["status"] != "complete":
        raise HTTPException(status_code=400,
            detail=f"Scan not complete yet. Status: {scan['status']}")

    return scan


@router.get("/{scan_id}/pdf")
async def get_pdf_url(scan_id: str, user = Depends(get_current_user)):
    """
    Returns a fresh signed download URL for the PDF report.
    Signed URLs expire after 24h so this regenerates one on demand.
    """
    result = supabase.table("scans")\
        .select("pdf_url, status")\
        .eq("id", scan_id)\
        .eq("user_id", user.id)\
        .execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="Scan not found")

    scan = result.data[0]
    if scan["status"] != "complete" or not scan.get("pdf_url"):
        raise HTTPException(status_code=400, detail="PDF not ready yet")

    # Regenerate signed URL (in case original expired)
    filename = f"reports/{scan_id}.pdf"
    try:
        signed = supabase.storage.from_("reports")\
            .create_signed_url(filename, 86400)  # 24 hours
        return {"url": signed["signedURL"]}
    except Exception:
        # Fall back to stored URL if regeneration fails
        return {"url": scan["pdf_url"]}


@router.get("")
async def list_scans(user = Depends(get_current_user)):
    """
    Returns scan history for the sidebar.
    Most recent first, limited to 30.
    """
    result = supabase.table("scans")\
        .select("id, github_username, role, status, "
                "overall_score, created_at, step_detail, result")\
        .eq("user_id", user.id)\
        .order("created_at", desc=True)\
        .limit(30)\
        .execute()

    return result.data or []


@router.delete("/{scan_id}")
async def delete_scan(scan_id: str, user = Depends(get_current_user)):
    """Removes a scan from history."""
    supabase.table("scans")\
        .delete()\
        .eq("id", scan_id)\
        .eq("user_id", user.id)\
        .execute()

    # Also delete PDF from storage
    try:
        supabase.storage.from_("reports")\
            .remove([f"reports/{scan_id}.pdf"])
    except Exception:
        pass  # PDF may not exist, not critical

    return {"status": "deleted"}
