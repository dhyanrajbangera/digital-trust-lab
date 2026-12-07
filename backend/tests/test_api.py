from fastapi.testclient import TestClient

from backend.app import main
from backend.app.routes import media
from backend.app.main import app

client = TestClient(app)


def test_health_and_static_application_are_available():
    health = client.get("/api/health")
    page = client.get("/")
    script = client.get("/app.js")
    stylesheet = client.get("/styles.css")

    assert health.status_code == 200
    assert health.json()["media_model"] == "unavailable"
    assert health.headers["cache-control"] == "no-store"
    assert page.status_code == 200
    assert "Digital Trust Lab" in page.text
    assert page.headers["x-content-type-options"] == "nosniff"
    assert script.status_code == 200
    assert "renderDashboard" in script.text
    assert stylesheet.status_code == 200
    assert ":root" in stylesheet.text


def test_fraud_endpoint_returns_rule_based_result():
    response = client.post("/api/fraud/analyze", json={"text": "Urgent: send the password code now or your account will be suspended", "scenario": "account"})

    assert response.status_code == 200
    assert response.json()["analysis_type"] == "rule_based"
    assert response.json()["risk_category"] == "high"


def test_validation_errors_do_not_echo_submitted_content():
    secret_value = "private marker"
    response = client.post("/api/fraud/analyze", json={"text": secret_value * 500, "url": "javascript:bad()"})

    assert response.status_code == 422
    assert secret_value not in response.text
    assert "javascript" not in response.text


def test_media_endpoint_returns_metadata_but_no_confidence_score():
    png = b"\x89PNG\r\n\x1a\n" + (13).to_bytes(4, "big") + b"IHDR" + (20).to_bytes(4, "big") + (10).to_bytes(4, "big") + b"\x08\x02\x00\x00\x00"
    response = client.post(
        "/api/media/inspect",
        content=png,
        headers={"content-type": "application/octet-stream", "x-file-name": "test.png", "x-declared-content-type": "image/png"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["metadata"]["width"] == 20
    assert body["forensic_analysis"]["status"] == "unavailable"
    assert body["forensic_analysis"]["confidence"] is None
    assert body["storage"] == "memory_only_discarded_after_response"


def test_media_size_limit_is_checked_before_inspection(monkeypatch):
    monkeypatch.setattr(media, "MAX_UPLOAD_BYTES", 8)
    response = client.post(
        "/api/media/inspect",
        content=b"\x89PNG\r\n\x1a\n\x00",
        headers={"content-type": "application/octet-stream", "x-file-name": "test.png", "x-declared-content-type": "image/png"},
    )

    assert response.status_code == 413
    assert "size limit" in response.json()["detail"]


def test_api_rate_limit_is_enforced(monkeypatch):
    with main._request_times_lock:
        main._request_times.clear()
    monkeypatch.setattr(main, "RATE_LIMIT_PER_MINUTE", 1)
    payload = {"text": "Ordinary project update"}

    first = client.post("/api/fraud/analyze", json=payload)
    second = client.post("/api/fraud/analyze", json=payload)

    assert first.status_code == 200
    assert second.status_code == 429
    assert second.headers["cache-control"] == "no-store"
    monkeypatch.setattr(main, "RATE_LIMIT_PER_MINUTE", 30)
    with main._request_times_lock:
        main._request_times.clear()
