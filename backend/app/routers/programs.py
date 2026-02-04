from fastapi import APIRouter, HTTPException, Query
from app.services.supabase import get_supabase_admin
from app.schemas.programs import ProgramType

router = APIRouter()


@router.get("/programs", response_model=dict)
def list_programs(program_type: ProgramType | None = Query(default=None, alias="type")) -> dict:
    supabase = get_supabase_admin()
    query = supabase.table("programs").select(
        "id, program_code, name, program_type, description, duration_weeks, delivery_mode, price_inr, is_active"
    ).eq("is_active", True)

    if program_type:
        query = query.eq("program_type", program_type.value)

    result = query.order("name").execute()
    if getattr(result, "error", None):
        raise HTTPException(status_code=500, detail="Unable to load programs")

    programs = result.data or []
    return {"programs": programs}


@router.get("/programs/{program_id}")
def get_program(program_id: str) -> dict:
    supabase = get_supabase_admin()
    result = supabase.table("programs").select(
        "id, program_code, name, program_type, description, duration_weeks, delivery_mode, price_inr, is_active"
    ).eq("id", program_id).eq("is_active", True).limit(1).execute()

    if getattr(result, "error", None):
        raise HTTPException(status_code=500, detail="Unable to load program")

    if not result.data:
        raise HTTPException(status_code=404, detail="Program not found")

    return {"program": result.data[0]}
