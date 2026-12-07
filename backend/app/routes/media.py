"""Memory-only media intake and metadata endpoint."""

from __future__ import annotations

from urllib.parse import unquote

from fastapi import APIRouter, HTTPException, Request

from ..config import settings
from ..providers.media import media_analyzer
from ..services.media_inspection import inspect_media

router = APIRouter(prefix="/api/media", tags=["media intelligence"])
MAX_UPLOAD_BYTES = settings.max_upload_bytes


async def _read_bounded_body(request: Request, max_bytes: int) -> bytes:
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > max_bytes:
                raise HTTPException(status_code=413, detail="The file exceeds the configured size limit.")
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="The request length is invalid.") from exc

    chunks = bytearray()
    async for chunk in request.stream():
        if len(chunks) + len(chunk) > max_bytes:
            raise HTTPException(status_code=413, detail="The file exceeds the configured size limit.")
        chunks.extend(chunk)
    return bytes(chunks)


@router.post("/inspect")
async def inspect(request: Request) -> dict[str, object]:
    request_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    if request_type != "application/octet-stream":
        raise HTTPException(status_code=415, detail="Send the file as application/octet-stream.")

    encoded_name = request.headers.get("x-file-name", "uploaded-media")
    if len(encoded_name) > 512:
        raise HTTPException(status_code=400, detail="The file name is too long.")
    filename = unquote(encoded_name)
    if any(ord(char) < 32 for char in filename):
        raise HTTPException(status_code=400, detail="The file name is invalid.")
    declared_type = request.headers.get("x-declared-content-type", "")[:128]
    data = await _read_bounded_body(request, MAX_UPLOAD_BYTES)
    metadata = inspect_media(filename, declared_type, data)
    prediction = media_analyzer.analyze(data, str(metadata["media_type"]))
    return {
        "metadata": metadata,
        "forensic_analysis": {
            "status": prediction.status,
            "provider": prediction.provider,
            "label": prediction.label,
            "confidence": prediction.confidence,
            "explanation": prediction.explanation,
        },
        "storage": "memory_only_discarded_after_response",
    }
