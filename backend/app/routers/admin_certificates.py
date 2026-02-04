from datetime import date, datetime
import secrets
import string
from fastapi import APIRouter, Depends, HTTPException
from app.dependencies.auth import require_admin
from app.schemas.certificates import CertificateIssue, CertificateRevoke
from app.services.supabase import get_supabase_admin

router = APIRouter()


def _error(detail: str, status: int = 400) -> None:
    raise HTTPException(status_code=status, detail=detail)


def _code_for_program(program_type: str) -> str:
    mapping = {
        "course": "CRS",
        "internship": "INT",
        "project": "PRJ"
    }
    return mapping.get(program_type, "GEN")


def _generate_certificate_id(program_type: str, year: int) -> str:
    suffix = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(6))
    return f"IDX0-{_code_for_program(program_type)}-{year}-{suffix}"


def _unique_certificate_id(program_type: str) -> str:
    supabase = get_supabase_admin()
    year = date.today().year
    for _ in range(10):
        candidate = _generate_certificate_id(program_type, year)
        exists = supabase.table("certificates").select("id").eq("certificate_id", candidate).limit(1).execute()
        if not getattr(exists, "data", None):
            return candidate
    raise RuntimeError("Unable to generate unique certificate ID")


@router.get("/admin/certificates")
def admin_list_certificates(user: dict = Depends(require_admin)) -> dict:
    supabase = get_supabase_admin()
    result = supabase.table("certificates").select(
        "id, certificate_id, student_id, program_id, student_name, program_name, issued_at, status, revoked_at, revoked_reason"
    ).order("issued_at", desc=True).execute()

    if getattr(result, "error", None):
        _error("Unable to load certificates", 500)

    return {"certificates": result.data or []}


@router.post("/admin/certificates", status_code=201)
def issue_certificate(payload: CertificateIssue, user: dict = Depends(require_admin)) -> dict:
    supabase = get_supabase_admin()

    student = supabase.table("students").select("id, full_name").eq("id", payload.student_id).limit(1).execute()
    if getattr(student, "error", None):
        _error("Unable to load student", 500)
    if not student.data:
        _error("Student not found", 404)

    program = supabase.table("programs").select("id, name, program_type").eq("id", payload.program_id).limit(1).execute()
    if getattr(program, "error", None):
        _error("Unable to load program", 500)
    if not program.data:
        _error("Program not found", 404)

    program_row = program.data[0]
    student_row = student.data[0]

    certificate_id = _unique_certificate_id(program_row.get("program_type"))

    insert_payload = {
        "certificate_id": certificate_id,
        "student_id": student_row.get("id"),
        "program_id": program_row.get("id"),
        "student_name": student_row.get("full_name"),
        "program_name": program_row.get("name"),
        "issued_at": payload.issued_at or date.today().isoformat(),
        "status": "valid"
    }

    insert_result = supabase.table("certificates").insert(insert_payload).execute()
    if getattr(insert_result, "error", None):
        _error("Unable to issue certificate", 500)

    certificate = insert_result.data[0] if insert_result.data else None
    return {"certificate": certificate}


@router.patch("/admin/certificates/{certificate_id}/revoke")
def revoke_certificate(certificate_id: str, payload: CertificateRevoke, user: dict = Depends(require_admin)) -> dict:
    supabase = get_supabase_admin()

    update_payload = {
        "status": "revoked",
        "revoked_at": datetime.utcnow().isoformat() + "Z",
        "revoked_reason": payload.revoked_reason
    }

    update_result = supabase.table("certificates").update(update_payload).eq("certificate_id", certificate_id).execute()
    if getattr(update_result, "error", None):
        _error("Unable to revoke certificate", 500)
    if not update_result.data:
        _error("Certificate not found", 404)

    return {"certificate": update_result.data[0]}
