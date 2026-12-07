"""Validated request and response models. Request values are never echoed in errors."""

from ipaddress import ip_address
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


Scenario = Literal["payment", "identity", "account", "message"]


class FraudAnalysisRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    text: str = Field(default="", max_length=5000)
    url: str | None = Field(default=None, max_length=2048)
    scenario: Scenario = "message"

    @field_validator("url")
    @classmethod
    def validate_url(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return None
        if any(ord(char) < 32 or char.isspace() for char in value):
            raise ValueError("URL contains invalid whitespace")
        try:
            parsed = urlsplit(value)
            hostname = parsed.hostname
            _ = parsed.port  # Reject malformed ports during validation.
        except ValueError as exc:
            raise ValueError("URL is malformed") from exc
        if parsed.scheme.lower() not in {"http", "https"} or not parsed.netloc or not hostname:
            raise ValueError("Only absolute HTTP or HTTPS URLs can be reviewed")
        try:
            ip_address(hostname)
        except ValueError:
            pass
        return value

    @model_validator(mode="after")
    def require_content(self) -> "FraudAnalysisRequest":
        if not self.text and not self.url:
            raise ValueError("Provide message text or a URL to review")
        return self
