from fastapi import APIRouter, Depends, HTTPException
from app.dependencies.auth import require_admin
from app.services.supabase import get_supabase_admin

router = APIRouter()


def _error(detail: str, status: int = 400) -> None:
    raise HTTPException(status_code=status, detail=detail)


@router.get("/admin/students")
def admin_list_students(user: dict = Depends(require_admin)) -> dict:
    supabase = get_supabase_admin()
    result = supabase.table("students").select(
        "id, full_name, email, institution, created_at"
    ).order("created_at", desc=True).execute()

    if getattr(result, "error", None):
        _error("Unable to load students", 500)

    return {"students": result.data or []}
