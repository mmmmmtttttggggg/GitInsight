from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from database import supabase
from auth import get_current_user
from pipeline.role_config import ROLE_CONFIGS

router = APIRouter()

@router.get("/template/{role}")
async def get_template(role: str, user = Depends(get_current_user)):
    """
    Returns the default rubric template for a role,
    merged with any saved company weight overrides for this user.
    Called when recruiter clicks a role category card.
    """
    if role not in ROLE_CONFIGS:
        raise HTTPException(status_code=404,
            detail=f"Role '{role}' not found. "
                   f"Valid roles: {list(ROLE_CONFIGS.keys())}")

    config   = ROLE_CONFIGS[role]
    template = {
        "role":         config.role,
        "display_name": config.display_name,
        "criteria": [
            {
                "key":            c.key,
                "label":          c.label,
                "description":    c.description,
                "default_weight": c.default_weight,
            }
            for c in config.criteria
        ]
    }

    # Merge saved company weight overrides if they exist
    saved = supabase.table("company_rubrics")\
        .select("weight_overrides")\
        .eq("user_id", user.id)\
        .execute()

    if saved.data and saved.data[0].get("weight_overrides"):
        overrides = saved.data[0]["weight_overrides"]
        for criterion in template["criteria"]:
            if criterion["key"] in overrides:
                criterion["default_weight"] = overrides[criterion["key"]]

    return template


@router.get("/company")
async def get_company_rubric(user = Depends(get_current_user)):
    """Returns the user's saved company-level weight overrides."""
    result = supabase.table("company_rubrics")\
        .select("*")\
        .eq("user_id", user.id)\
        .execute()
    
    if not result.data:
        return {"weight_overrides": {}}
    return result.data[0]


class SaveRubricBody(BaseModel):
    weight_overrides: dict   # {"error_handling": 9, "async_hygiene": 7}

@router.put("/company")
async def save_company_rubric(
    body: SaveRubricBody,
    user = Depends(get_current_user)
):
    """
    Saves company-level weight overrides.
    These pre-populate sliders on every future scan for this user.
    """
    supabase.table("company_rubrics")\
        .update({"weight_overrides": body.weight_overrides})\
        .eq("user_id", user.id)\
        .execute()
    return {"status": "saved"}