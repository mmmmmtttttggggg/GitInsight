from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from database import supabase
from auth import get_current_user

router = APIRouter()

class RegisterBody(BaseModel):
    name: str
    company_name: Optional[str] = None   # optional — privacy-respecting

@router.post("/register")
async def register(body: RegisterBody, user = Depends(get_current_user)):
    """
    Called once after Supabase auth signup.
    Creates the application-level user record and default rubric row.
    """
    # Check if user record already exists (idempotent)
    existing = supabase.table("users")\
        .select("id")\
        .eq("id", user.id)\
        .execute()
    
    if not existing.data:
        supabase.table("users").insert({
            "id":           user.id,
            "email":        user.email,
            "name":         body.name,
            "company_name": body.company_name,
        }).execute()

        # Create empty company rubric row for this user
        supabase.table("company_rubrics").insert({
            "user_id":          user.id,
            "company_name":     body.company_name,
            "weight_overrides": {},   # empty until recruiter customizes
        }).execute()

    return {"status": "ok", "user_id": user.id}


@router.get("/me")
async def get_me(user = Depends(get_current_user)):
    """
    Returns the full user profile including company name.
    Called by frontend after every login to populate global state.
    """
    result = supabase.table("users")\
        .select("*")\
        .eq("id", user.id)\
        .execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="User not found")
    
    return result.data[0]