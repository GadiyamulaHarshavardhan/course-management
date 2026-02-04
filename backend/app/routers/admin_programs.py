from fastapi import APIRouter, Depends, HTTPException
from app.dependencies.auth import require_admin
from app.services.supabase import get_supabase_admin
from app.schemas.programs import ProgramCreate, ProgramUpdate

router = APIRouter()


def _error(detail: str, status: int = 400) -> None:
    raise HTTPException(status_code=status, detail=detail)


@router.get("/admin/programs")
def admin_list_programs(user: dict = Depends(require_admin)) -> dict:
    supabase = get_supabase_admin()
    result = supabase.table("programs").select(
        "id, program_code, name, program_type, description, duration_weeks, delivery_mode, price_inr, is_active, created_at"
    ).order("created_at", desc=True).execute()

    if getattr(result, "error", None):
        _error("Unable to load programs", 500)

    return {"programs": result.data or []}


@router.post("/admin/programs", status_code=201)
def admin_create_program(payload: ProgramCreate, user: dict = Depends(require_admin)) -> dict:
    supabase = get_supabase_admin()
    insert_result = supabase.table("programs").insert(payload.dict()).execute()

    if getattr(insert_result, "error", None):
        _error("Unable to create program", 500)

    program = insert_result.data[0] if insert_result.data else None
    return {"program": program}


@router.put("/admin/programs/{program_id}")
def admin_update_program(program_id: str, payload: ProgramUpdate, user: dict = Depends(require_admin)) -> dict:
    supabase = get_supabase_admin()
    update_payload = {k: v for k, v in payload.dict().items() if v is not None}
    if not update_payload:
        _error("No updates provided", 400)

    update_result = supabase.table("programs").update(update_payload).eq("id", program_id).execute()
    if getattr(update_result, "error", None):
        _error("Unable to update program", 500)

    if not update_result.data:
        _error("Program not found", 404)

    program = update_result.data[0]
    return {"program": program}


@router.delete("/admin/programs/{program_id}")
def admin_delete_program(program_id: str, user: dict = Depends(require_admin)) -> dict:
    supabase = get_supabase_admin()
    delete_result = supabase.table("programs").delete().eq("id", program_id).execute()
    if getattr(delete_result, "error", None):
        _error("Unable to delete program", 500)

    if not delete_result.data:
        _error("Program not found", 404)

    return {"deleted": True}
