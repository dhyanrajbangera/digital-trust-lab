from backend.app.schemas import FraudAnalysisRequest
from backend.app.services.fraud_analyzer import analyze_fraud


def test_message_rules_return_explainable_high_risk_result():
    result = analyze_fraud("Urgent, keep this secret. Buy gift cards and send me the codes.")

    assert result["analysis_type"] == "rule_based"
    assert result["model_status"] == "not_used"
    assert result["risk_category"] == "high"
    assert result["risk_score"] == 50
    assert {item["id"] for item in result["indicators"]} == {"urgency", "secrecy", "payment"}
    assert result["recommendation"]


def test_clean_text_does_not_claim_the_request_is_safe():
    result = analyze_fraud("Please review the quarterly agenda.")

    assert result["risk_category"] == "low"
    assert result["risk_score"] == 0
    assert "not proof of safety" in result["recommendation"]


def test_url_rules_are_explainable_and_do_not_require_network_access():
    result = analyze_fraud(url="http://192.0.2.1:8080/account")

    assert result["risk_category"] == "medium"
    assert {item["id"] for item in result["indicators"]} == {
        "url_insecure_transport", "url_ip_host", "url_nonstandard_port"
    }


def test_url_request_rejects_non_http_schemes():
    try:
        FraudAnalysisRequest(url="javascript:alert(1)")
    except Exception as exc:
        assert "Only absolute HTTP or HTTPS URLs" in str(exc)
    else:
        raise AssertionError("Non-HTTP URL was accepted")
