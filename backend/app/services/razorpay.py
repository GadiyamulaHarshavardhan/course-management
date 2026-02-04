import hashlib
import hmac
import httpx
from app.core.config import get_settings

_settings = get_settings()
_http = httpx.Client(http2=False, timeout=httpx.Timeout(30.0))


def _credentials():
    key_id = _settings.razorpay_key_id
    key_secret = _settings.razorpay_key_secret
    if not key_id or not key_secret:
        raise RuntimeError("Razorpay is not configured.")
    return key_id, key_secret


def create_order(amount: int, currency: str, receipt: str, notes: dict | None = None) -> dict:
    key_id, key_secret = _credentials()
    payload = {
        "amount": amount,
        "currency": currency,
        "receipt": receipt
    }
    if notes:
        payload["notes"] = notes

    response = _http.post(
        "https://api.razorpay.com/v1/orders",
        auth=(key_id, key_secret),
        json=payload
    )
    response.raise_for_status()
    return response.json()


def verify_signature(order_id: str, payment_id: str, signature: str) -> bool:
    _, key_secret = _credentials()
    message = f"{order_id}|{payment_id}".encode()
    expected = hmac.new(key_secret.encode(), message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def public_key_id() -> str:
    key_id, _ = _credentials()
    return key_id
