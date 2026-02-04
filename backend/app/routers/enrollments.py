from fastapi import APIRouter, Depends, HTTPException
from app.dependencies.auth import get_current_user
from app.services.supabase import get_supabase_admin
from app.schemas.enrollments import EnrollmentCreate

router = APIRouter()


def _error(detail: str, status: int = 400) -> None:
    raise HTTPException(status_code=status, detail=detail)


@router.get("/enrollments")
def list_enrollments(user: dict = Depends(get_current_user)) -> dict:
    user_id = user.get("sub")
    if not user_id:
        _error("Invalid token payload", 401)

    supabase = get_supabase_admin()
    result = supabase.table("enrollments").select(
        "id, status, enrolled_at, program_id, programs (id, program_code, name, program_type, duration_weeks, delivery_mode)"
    ).eq("student_id", user_id).order("enrolled_at", desc=True).execute()

    if getattr(result, "error", None):
        _error("Unable to load enrollments", 500)

    enrollments = []
    for row in (result.data or []):
        program = row.get("programs")
        enrollments.append({
            "id": row.get("id"),
            "status": row.get("status"),
            "enrolled_at": row.get("enrolled_at"),
            "program_id": row.get("program_id"),
            "program": program
        })

    return {"enrollments": enrollments}


@router.post("/enrollments", status_code=201)
def create_enrollment(payload: EnrollmentCreate, user: dict = Depends(get_current_user)) -> dict:
    user_id = user.get("sub")
    if not user_id:
        _error("Invalid token payload", 401)

    supabase = get_supabase_admin()
    program_result = supabase.table("programs").select(
        "id, name, program_type, is_active, price_inr"
    ).eq("id", payload.program_id).limit(1).execute()

    if getattr(program_result, "error", None):
        _error("Unable to verify program", 500)

    if not program_result.data:
        _error("Program not found", 404)

    program = program_result.data[0]
    if not program.get("is_active"):
        _error("Program is not active", 400)

    price_inr = int(program.get("price_inr") or 0)
    if price_inr > 0:
        payment = supabase.table("payments").select("id").eq("student_id", user_id).eq("program_id", payload.program_id).eq("status", "paid").limit(1).execute()
        if getattr(payment, "error", None):
            _error("Unable to verify payment status", 500)
        if not payment.data:
            _error("Payment required before enrollment", 402)

    existing = supabase.table("enrollments").select("id").eq("student_id", user_id).eq("program_id", payload.program_id).limit(1).execute()
    if getattr(existing, "error", None):
        _error("Unable to verify enrollment", 500)
    if existing.data:
        _error("Already enrolled", 409)

    insert_result = supabase.table("enrollments").insert({
        "student_id": user_id,
        "program_id": payload.program_id,
        "status": "pending"
    }).execute()

    if getattr(insert_result, "error", None):
        _error("Unable to create enrollment", 500)

    enrollment = insert_result.data[0] if insert_result.data else None
    return {"enrollment": enrollment}
