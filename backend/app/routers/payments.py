from datetime import datetime
import time
from fastapi import APIRouter, Depends, HTTPException
from app.dependencies.auth import get_current_user
from app.schemas.payments import PaymentOrderCreate, PaymentVerify
from app.services.supabase import get_supabase_admin
from app.services.razorpay import create_order, verify_signature, public_key_id

router = APIRouter()


def _error(detail: str, status: int = 400) -> None:
    raise HTTPException(status_code=status, detail=detail)


def _receipt(program_code: str, user_id: str) -> str:
    stamp = str(int(time.time()))
    base = f"IDX0-{program_code}-{user_id[:6]}-{stamp}"
    return base[:40]


@router.post("/payments/orders")
def create_payment_order(payload: PaymentOrderCreate, user: dict = Depends(get_current_user)) -> dict:
    user_id = user.get("sub")
    if not user_id:
        _error("Invalid token payload", 401)

    supabase = get_supabase_admin()
    program_result = supabase.table("programs").select(
        "id, name, program_type, program_code, price_inr, is_active"
    ).eq("id", payload.program_id).limit(1).execute()

    if getattr(program_result, "error", None):
        _error("Unable to load program", 500)

    if not program_result.data:
        _error("Program not found", 404)

    program = program_result.data[0]
    if not program.get("is_active"):
        _error("Program is not active", 400)

    price_inr = int(program.get("price_inr") or 0)
    if price_inr <= 0:
        _error("Program does not require payment", 400)

    amount = price_inr * 100
    order = create_order(
        amount=amount,
        currency="INR",
        receipt=_receipt(program.get("program_code") or "IDX0", user_id),
        notes={"program_id": program.get("id"), "student_id": user_id}
    )

    insert_payload = {
        "order_id": order.get("id"),
        "student_id": user_id,
        "program_id": program.get("id"),
        "amount": amount,
        "currency": "INR",
        "status": "created",
        "created_at": datetime.utcnow().isoformat() + "Z"
    }

    insert_result = supabase.table("payments").insert(insert_payload).execute()
    if getattr(insert_result, "error", None):
        _error("Unable to store payment order", 500)

    return {
        "order_id": order.get("id"),
        "amount": amount,
        "currency": "INR",
        "key_id": public_key_id(),
        "program": {
            "id": program.get("id"),
            "name": program.get("name"),
            "program_type": program.get("program_type"),
            "program_code": program.get("program_code"),
            "price_inr": price_inr
        }
    }


@router.post("/payments/verify")
def verify_payment(payload: PaymentVerify, user: dict = Depends(get_current_user)) -> dict:
    user_id = user.get("sub")
    if not user_id:
        _error("Invalid token payload", 401)

    if not verify_signature(payload.order_id, payload.payment_id, payload.signature):
        _error("Payment signature verification failed", 400)

    supabase = get_supabase_admin()
    payment_result = supabase.table("payments").select(
        "id, order_id, status, program_id"
    ).eq("order_id", payload.order_id).eq("student_id", user_id).limit(1).execute()

    if getattr(payment_result, "error", None):
        _error("Unable to verify payment", 500)

    if not payment_result.data:
        _error("Payment record not found", 404)

    payment_row = payment_result.data[0]

    if payment_row.get("status") != "paid":
        update_payload = {
            "status": "paid",
            "payment_id": payload.payment_id,
            "signature": payload.signature,
            "paid_at": datetime.utcnow().isoformat() + "Z"
        }
        update_result = supabase.table("payments").update(update_payload).eq("order_id", payload.order_id).execute()
        if getattr(update_result, "error", None):
            _error("Unable to update payment", 500)

    # Create enrollment if missing
    existing = supabase.table("enrollments").select("id").eq("student_id", user_id).eq("program_id", payment_row.get("program_id")).limit(1).execute()
    if getattr(existing, "error", None):
        _error("Unable to verify enrollment", 500)

    if not existing.data:
        enroll_result = supabase.table("enrollments").insert({
            "student_id": user_id,
            "program_id": payment_row.get("program_id"),
            "status": "active"
        }).execute()
        if getattr(enroll_result, "error", None):
            _error("Unable to create enrollment", 500)

    return {"status": "paid"}
