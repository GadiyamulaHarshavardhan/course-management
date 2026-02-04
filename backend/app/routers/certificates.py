from fastapi import APIRouter, Depends, HTTPException, Query
from app.dependencies.auth import get_current_user
from app.services.supabase import get_supabase_admin

router = APIRouter()


def _error(detail: str, status: int = 400) -> None:
    raise HTTPException(status_code=status, detail=detail)


@router.get("/certificates")
def list_certificates(user: dict = Depends(get_current_user)) -> dict:
    user_id = user.get("sub")
    if not user_id:
        _error("Invalid token payload", 401)

    supabase = get_supabase_admin()
    result = supabase.table("certificates").select(
        "id, certificate_id, student_id, program_id, student_name, program_name, issued_at, status, revoked_at, revoked_reason"
    ).eq("student_id", user_id).order("issued_at", desc=True).execute()

    if getattr(result, "error", None):
        _error("Unable to load certificates", 500)

    return {"certificates": result.data or []}


@router.get("/certificates/verify")
def verify_certificate(certificate_id: str = Query(..., min_length=6)) -> dict:
    supabase = get_supabase_admin()
    result = supabase.rpc("verify_certificate", {"p_certificate_id": certificate_id}).execute()

    if getattr(result, "error", None):
        _error("Unable to verify certificate", 500)

    if not result.data:
        _error("Certificate not found", 404)

    record = result.data[0]
    return {"certificate": record}
