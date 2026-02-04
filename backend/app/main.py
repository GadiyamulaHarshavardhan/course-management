from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.responses import Response
from app.core.config import get_settings
from app.routers import health, students, admin, programs, enrollments, admin_programs, certificates, admin_certificates, admin_students, admin_enrollments, payments

settings = get_settings()

app = FastAPI(
    title="Index0 Technologies API",
    version="0.1.0",
    docs_url="/docs" if settings.app_env != "production" else None,
    redoc_url="/redoc" if settings.app_env != "production" else None
)

default_dev_origins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:3000",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://localhost:5173"
]

allowed_origins = settings.allowed_origins or (default_dev_origins if settings.app_env != "production" else [])
allow_origin_regex = None
allow_credentials = True

if settings.app_env != "production":
    # Dev convenience: allow any localhost/127.0.0.1 origin on any port.
    allow_origin_regex = r"^https?://(localhost|127\\.0\\.0\\.1)(:\\d+)?$"

if allowed_origins or allow_origin_regex:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_origin_regex=allow_origin_regex,
        allow_credentials=allow_credentials,
        allow_methods=["*"],
        allow_headers=["*"]
    )


def _is_dev_origin(origin: str | None) -> bool:
    if not origin:
        return False
    return origin.startswith("http://localhost") or origin.startswith("http://127.0.0.1")


@app.middleware("http")
async def dev_cors_fallback(request: Request, call_next):
    origin = request.headers.get("origin")
    if settings.app_env != "production" and _is_dev_origin(origin):
        if request.method == "OPTIONS":
            response = Response(status_code=204)
        else:
            response = await call_next(request)

        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Vary"] = "Origin"
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Access-Control-Allow-Headers"] = "Authorization,Content-Type"
        response.headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,PATCH,DELETE,OPTIONS"
        return response

    return await call_next(request)


app.include_router(health.router)
app.include_router(students.router)
app.include_router(admin.router)
app.include_router(programs.router)
app.include_router(enrollments.router)
app.include_router(admin_programs.router)
app.include_router(certificates.router)
app.include_router(admin_certificates.router)
app.include_router(admin_students.router)
app.include_router(admin_enrollments.router)
app.include_router(payments.router)


@app.on_event("startup")
def validate_settings() -> None:
    settings.validate()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
