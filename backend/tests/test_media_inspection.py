import pytest
from fastapi import HTTPException

from backend.app.services.media_inspection import inspect_media


def png_header(width: int = 64, height: int = 32) -> bytes:
    return (
        b"\x89PNG\r\n\x1a\n"
        + (13).to_bytes(4, "big")
        + b"IHDR"
        + width.to_bytes(4, "big")
        + height.to_bytes(4, "big")
        + b"\x08\x02\x00\x00\x00"
    )


def test_png_signature_dimensions_and_filename_are_inspected():
    result = inspect_media(r"C:\\private\\sample.png", "image/png", png_header())

    assert result["filename"] == "sample.png"
    assert result["media_type"] == "image/png"
    assert result["width"] == 64
    assert result["height"] == 32
    assert "EXIF" in result["metadata_note"]


def test_file_extension_must_match_content_signature():
    with pytest.raises(HTTPException) as exc:
        inspect_media("photo.png", "image/png", b"GIF89a\x01\x00\x01\x00")

    assert exc.value.status_code == 415


def test_unsupported_or_empty_content_is_rejected():
    with pytest.raises(HTTPException) as unsupported:
        inspect_media("sample.exe", "application/octet-stream", b"MZ-not-a-media-file")
    with pytest.raises(HTTPException) as empty:
        inspect_media("sample.png", "image/png", b"")

    assert unsupported.value.status_code == 415
    assert empty.value.status_code == 400


def test_excessive_image_dimensions_are_rejected():
    with pytest.raises(HTTPException) as exc:
        inspect_media("huge.png", "image/png", png_header(100_000, 100_000))

    assert exc.value.status_code == 413


def test_video_signature_reports_metadata_without_model_output():
    result = inspect_media("clip.webm", "video/webm", b"\x1a\x45\xdf\xa3" + b"\x00" * 20)

    assert result["media_type"] == "video/webm"
    assert result["container"] == "webm"
    assert result["duration_seconds"] is None
