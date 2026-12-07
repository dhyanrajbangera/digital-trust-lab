"""Media model-provider boundary. No detector is bundled or simulated."""

from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class MediaPrediction:
    status: str
    provider: str | None
    label: str | None
    confidence: float | None
    explanation: str


class MediaAnalyzer(Protocol):
    """A future, independently evaluated image/video forensic provider."""

    def analyze(self, media: bytes, media_type: str) -> MediaPrediction: ...


class UnavailableMediaAnalyzer:
    """Safe default until an actual model and evaluation protocol are configured."""

    def analyze(self, media: bytes, media_type: str) -> MediaPrediction:
        del media, media_type
        return MediaPrediction(
            status="unavailable",
            provider=None,
            label=None,
            confidence=None,
            explanation="No forensic media model is configured. Metadata inspection does not assess authenticity.",
        )


media_analyzer: MediaAnalyzer = UnavailableMediaAnalyzer()
