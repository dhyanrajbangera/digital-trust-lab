"""Fraud and URL triage API. It performs no DNS or network requests."""

from fastapi import APIRouter

from ..schemas import FraudAnalysisRequest
from ..services.fraud_analyzer import analyze_fraud

router = APIRouter(prefix="/api/fraud", tags=["fraud intelligence"])


@router.post("/analyze")
def analyze(request: FraudAnalysisRequest) -> dict[str, object]:
    return analyze_fraud(text=request.text, url=request.url, scenario=request.scenario)
