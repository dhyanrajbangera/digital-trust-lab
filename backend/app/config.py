"""Environment-backed configuration for the single-user local service."""

from dataclasses import dataclass
import os


def _positive_int(name: str, default: int, *, minimum: int, maximum: int) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        value = int(raw)
    except ValueError as exc:
        raise RuntimeError(f"{name} must be an integer") from exc
    if not minimum <= value <= maximum:
        raise RuntimeError(f"{name} must be between {minimum} and {maximum}")
    return value


@dataclass(frozen=True)
class Settings:
    max_upload_bytes: int = _positive_int("DTL_MAX_UPLOAD_MB", 15, minimum=1, maximum=50) * 1024 * 1024
    rate_limit_per_minute: int = _positive_int("DTL_RATE_LIMIT_PER_MINUTE", 30, minimum=1, maximum=600)


settings = Settings()
