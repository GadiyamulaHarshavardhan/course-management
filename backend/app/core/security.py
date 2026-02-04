import time
import jwt
from jwt import InvalidTokenError, PyJWKClient
from fastapi import HTTPException, status
from app.core.config import get_settings
from functools import lru_cache


@lru_cache(maxsize=1)
def _jwk_client() -> PyJWKClient:
    settings = get_settings()
    if not settings.supabase_url:
        raise RuntimeError("SUPABASE_URL is required for JWKS validation.")
    jwks_url = f"{settings.supabase_url}/auth/v1/.well-known/jwks.json"
    return PyJWKClient(jwks_url)


def _decode_with_jwks(token: str) -> dict:
    signing_key = _jwk_client().get_signing_key_from_jwt(token).key
    return jwt.decode(
        token,
        signing_key,
        algorithms=["ES256"],
        options={"verify_aud": False}
    )


def _decode_with_shared_secret(token: str, secret: str) -> dict:
    return jwt.decode(
        token,
        secret,
        algorithms=["HS256"],
        options={"verify_aud": False}
    )


def decode_access_token(token: str) -> dict:
    settings = get_settings()

    try:
        payload = _decode_with_jwks(token)
    except Exception:
        # Fallback for legacy HS256 tokens if a shared secret is configured.
        if settings.supabase_jwt_secret:
            try:
                payload = _decode_with_shared_secret(token, settings.supabase_jwt_secret)
            except InvalidTokenError:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        else:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    exp = payload.get("exp")
    if exp and exp < int(time.time()):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")

    return payload
