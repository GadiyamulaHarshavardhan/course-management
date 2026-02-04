from fastapi import APIRouter, Depends
from datetime import datetime
from app.dependencies.auth import require_admin

router = APIRouter()


@router.get("/admin/health")
def admin_health(user: dict = Depends(require_admin)) -> dict:
    return {
        "status": "ok",
        "time": datetime.utcnow().isoformat() + "Z",
        "admin_user": user.get("sub")
    }
