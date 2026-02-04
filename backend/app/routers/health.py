from fastapi import APIRouter
from datetime import datetime

router = APIRouter()


@router.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "time": datetime.utcnow().isoformat() + "Z"
    }
