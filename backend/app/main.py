"""Local FastAPI service and static application entry point."""

from __future__ import annotations

from collections import defaultdict, deque
from logging import getLogger
from pathlib import Path
from threading import Lock
from time import monotonic

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from .config import settings
from .routes.fraud import router as fraud_router
from .routes.media import router as media_router

logger = getLogger("digital_trust_lab")
FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend"

app = FastAPI(
    title="Digital Trust Lab API",
    version="0.2.0",
    description="A local-only service for explainable fraud triage and safe media metadata inspection.",
    docs_url="/api/docs",
    redoc_url=None,
)
app.include_router(fraud_router)
app.include_router(media_router)

_request_times: dict[str, deque[float]] = defaultdict(deque)
_request_times_lock = Lock()
RATE_WINDOW_SECONDS = 60.0
RATE_LIMIT_PER_MINUTE = settings.rate_limit_per_minute


@app.middleware("http")
async def secure_local_responses(request: Request, call_next):
    if request.url.path.startswith("/api/") and request.method in {"POST", "PUT", "PATCH", "DELETE"}:
        client_ip = request.client.host if request.client else "unknown"
        now = monotonic()
        with _request_times_lock:
            recent = _request_times[client_ip]
            while recent and now - recent[0] >= RATE_WINDOW_SECONDS:
                recent.popleft()
            if len(recent) >= RATE_LIMIT_PER_MINUTE:
                return JSONResponse(status_code=429, content={"detail": "Request rate limit reached. Try again in a minute."}, headers={"Cache-Control": "no-store"})
            recent.append(now)

    try:
        response = await call_next(request)
    except Exception:
        logger.exception("Unhandled request failure for %s", request.url.path)
        response = JSONResponse(status_code=500, content={"detail": "The request could not be completed."})

    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(RequestValidationError)
async def safe_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    del request, exc
    return JSONResponse(status_code=422, content={"detail": "Request did not satisfy validation rules."}, headers={"Cache-Control": "no-store"})


@app.exception_handler(StarletteHTTPException)
async def safe_http_error(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    del request
    detail = exc.detail if isinstance(exc.detail, str) else "The request could not be completed."
    return JSONResponse(status_code=exc.status_code, content={"detail": detail}, headers={"Cache-Control": "no-store"})


@app.get("/api/health", tags=["system"])
def health() -> dict[str, object]:
    return {"status": "ok", "service": "digital-trust-lab", "media_model": "unavailable", "persistence": "none"}


@app.get("/api/config", tags=["system"])
def public_config() -> dict[str, object]:
    return {
        "max_upload_bytes": settings.max_upload_bytes,
        "max_upload_mb": settings.max_upload_bytes // (1024 * 1024),
        "supported_extensions": [".jpg", ".jpeg", ".png", ".gif", ".webp", ".mp4", ".m4v", ".mov", ".webm"],
        "media_model_available": False,
    }


app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
