"""Bounded, signature-first media metadata inspection with no persistent storage."""

from __future__ import annotations

import re

from fastapi import HTTPException


EXTENSION_TYPES = {
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
    ".gif": "image/gif", ".webp": "image/webp", ".mp4": "video/mp4",
    ".m4v": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm",
}
ALIASES = {"image/jpg": "image/jpeg", "video/x-m4v": "video/mp4"}
JPEG_SOF_MARKERS = {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}
MAX_IMAGE_PIXELS = 40_000_000


def _safe_name(filename: str) -> str:
    leaf = filename.replace("\\", "/").split("/")[-1]
    safe = re.sub(r"[^A-Za-z0-9._-]", "_", leaf).strip("._")
    return (safe[:128] or "uploaded-media")


def _signature_type(data: bytes, extension: str) -> str | None:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return "image/gif"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if len(data) >= 16 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    if len(data) >= 12 and data[4:8] == b"ftyp":
        return "video/quicktime" if data[8:12] == b"qt  " else "video/mp4"
    if data.startswith(b"\x1a\x45\xdf\xa3"):
        return "video/webm"
    return None


def _jpeg_dimensions(data: bytes) -> tuple[int, int] | None:
    index = 2
    stop = min(len(data), 512 * 1024)
    while index + 4 <= stop:
        if data[index] != 0xFF:
            index += 1
            continue
        while index < stop and data[index] == 0xFF:
            index += 1
        if index >= stop:
            break
        marker = data[index]
        index += 1
        if marker in {0xD8, 0xD9, 0x01, *range(0xD0, 0xD8)}:
            continue
        if index + 2 > stop:
            break
        segment_length = int.from_bytes(data[index:index + 2], "big")
        if segment_length < 2 or index + segment_length > stop:
            break
        if marker in JPEG_SOF_MARKERS and segment_length >= 7:
            height = int.from_bytes(data[index + 3:index + 5], "big")
            width = int.from_bytes(data[index + 5:index + 7], "big")
            return width, height
        index += segment_length
    return None


def _webp_dimensions(data: bytes) -> tuple[int, int] | None:
    if len(data) < 30:
        return None
    chunk = data[12:16]
    if chunk == b"VP8X":
        width = 1 + int.from_bytes(data[24:27], "little")
        height = 1 + int.from_bytes(data[27:30], "little")
        return width, height
    if chunk == b"VP8 " and len(data) >= 30 and data[23:26] == b"\x9d\x01\x2a":
        width = int.from_bytes(data[26:28], "little") & 0x3FFF
        height = int.from_bytes(data[28:30], "little") & 0x3FFF
        return width, height
    if chunk == b"VP8L" and len(data) >= 25 and data[20] == 0x2F:
        bits = data[21:25]
        width = 1 + bits[0] + ((bits[1] & 0x3F) << 8)
        height = 1 + (bits[1] >> 6) + (bits[2] << 2) + ((bits[3] & 0x0F) << 10)
        return width, height
    return None


def _image_dimensions(data: bytes, media_type: str) -> tuple[int, int] | None:
    if media_type == "image/png" and len(data) >= 24:
        return int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")
    if media_type == "image/gif" and len(data) >= 10:
        return int.from_bytes(data[6:8], "little"), int.from_bytes(data[8:10], "little")
    if media_type == "image/jpeg":
        return _jpeg_dimensions(data)
    if media_type == "image/webp":
        return _webp_dimensions(data)
    return None


def inspect_media(filename: str, declared_content_type: str, data: bytes) -> dict[str, object]:
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    safe_filename = _safe_name(filename)
    extension = "." + safe_filename.rsplit(".", 1)[-1].lower() if "." in safe_filename else ""
    expected_type = EXTENSION_TYPES.get(extension)
    if expected_type is None:
        raise HTTPException(status_code=415, detail="This file extension is not supported.")

    detected_type = _signature_type(data, extension)
    if detected_type is None:
        raise HTTPException(status_code=415, detail="The file signature is not a supported image or video format.")
    video_aliases = {"video/mp4", "video/quicktime"}
    compatible_types = expected_type == detected_type or (expected_type in video_aliases and detected_type in video_aliases)
    if not compatible_types:
        raise HTTPException(status_code=415, detail="The file extension does not match its content.")

    declared = ALIASES.get((declared_content_type or "").lower(), (declared_content_type or "").lower())
    if declared and declared != "application/octet-stream" and declared not in {detected_type, expected_type}:
        raise HTTPException(status_code=415, detail="The declared media type does not match the file content.")

    metadata: dict[str, object] = {
        "filename": safe_filename,
        "media_type": detected_type,
        "size_bytes": len(data),
        "container": "image" if detected_type.startswith("image/") else detected_type.removeprefix("video/"),
        "width": None,
        "height": None,
        "duration_seconds": None,
        "metadata_note": "Container metadata only. Duration and embedded metadata are not extracted.",
    }
    dimensions = _image_dimensions(data, detected_type)
    if dimensions:
        width, height = dimensions
        if width <= 0 or height <= 0:
            raise HTTPException(status_code=422, detail="Image dimensions are invalid.")
        if width * height > MAX_IMAGE_PIXELS:
            raise HTTPException(status_code=413, detail="Image dimensions exceed the inspection limit.")
        metadata["width"] = width
        metadata["height"] = height
        metadata["metadata_note"] = "Image dimensions were read from the file header. Embedded EXIF and GPS data were not extracted."

    return metadata
