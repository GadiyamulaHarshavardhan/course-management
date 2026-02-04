from fastapi import APIRouter, Depends, HTTPException
from app.dependencies.auth import require_admin
from app.services.supabase import get_supabase_admin

router = APIRouter()


def _error(detail: str, status: int = 400) -> None:
    raise HTTPException(status_code=status, detail=detail)


@router.get("/admin/enrollments")
def admin_list_enrollments(user: dict = Depends(require_admin)) -> dict:
    supabase = get_supabase_admin()
    result = supabase.table("enrollments").select(
        "id, status, enrolled_at, student_id, program_id, students (full_name, email), programs (name, program_code, program_type)"
    ).order("enrolled_at", desc=True).execute()

    if getattr(result, "error", None):
        _error("Unable to load enrollments", 500)

    enrollments = []
    for row in (result.data or []):
        enrollments.append({
            "id": row.get("id"),
            "status": row.get("status"),
            "enrolled_at": row.get("enrolled_at"),
            "student": row.get("students"),
            "program": row.get("programs")
        })

    return {"enrollments": enrollments}
