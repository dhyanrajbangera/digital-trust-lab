"""Transparent, deterministic rules for preliminary fraud triage.

This service does not use a machine-learning model, access the network, or assert
whether a message or sender is fraudulent. A score is a count of configured cues.
"""

from __future__ import annotations

from dataclasses import dataclass
from ipaddress import ip_address
import re
from urllib.parse import urlsplit


@dataclass(frozen=True)
class Rule:
    id: str
    title: str
    points: int
    detail: str
    pattern: re.Pattern[str]


MESSAGE_RULES = (
    Rule("urgency", "Urgency or pressure", 15, "The wording pushes for immediate action.", re.compile(r"\b(urgent|immediately|right away|asap|act now|last chance|within (?:the )?hour|before (?:the )?close)\b", re.I)),
    Rule("secrecy", "Request for secrecy", 15, "The request asks the recipient to keep it private.", re.compile(r"\b(keep (?:this|it) (?:confidential|secret|between us)|don't tell|do not tell|keep quiet|no one else|discreet)\b", re.I)),
    Rule("payment", "Unusual payment method", 20, "The text mentions payment methods commonly used in scams.", re.compile(r"\b(gift cards?|crypto(?:currency)?|bitcoin|wire transfer|western union|moneygram|send (?:me )?(?:the )?codes?|buy.{0,28}cards?)\b", re.I)),
    Rule("credentials", "Credential or verification request", 30, "The text requests a password, passcode, or account recovery code.", re.compile(r"\b(password|passcode|one[- ]time code|verification code|2fa code|mfa code|authenticator code|login details|credentials|recovery code)\b", re.I)),
    Rule("channel_change", "Move to another channel", 10, "The text proposes a new or less trusted contact route.", re.compile(r"\b(text me|message me on|use my new number|new email|personal email|whatsapp|telegram|don't call|do not call)\b", re.I)),
    Rule("authority_pressure", "Authority or consequence pressure", 15, "A claimed authority or consequence may be used to prompt compliance.", re.compile(r"\b(ceo|chief executive|police|law enforcement|legal action|arrest|account will be (?:closed|suspended)|lose access|fired|terminate|penalty)\b", re.I)),
)

URL_RULES = (
    ("url_insecure_transport", "URL uses unencrypted HTTP", 10, "The URL does not use HTTPS. This does not alone prove malicious intent."),
    ("url_shortener", "URL uses a public link shortener", 15, "The final destination is obscured until independently expanded."),
    ("url_ip_host", "URL uses a raw IP address", 20, "A numeric host is less common for ordinary public sign-in pages."),
    ("url_punycode", "URL contains an internationalized punycode label", 20, "Visually similar characters may be used in look-alike domains."),
    ("url_userinfo", "URL contains embedded user information", 25, "Text before @ in a URL can disguise the destination host."),
    ("url_nonstandard_port", "URL specifies a non-standard port", 10, "A custom port is unusual for many public web services."),
)

SHORTENER_HOSTS = {"bit.ly", "t.co", "tinyurl.com", "is.gd", "cutt.ly", "rb.gy", "ow.ly", "buff.ly"}


def _url_indicators(url: str) -> list[dict[str, object]]:
    parsed = urlsplit(url)
    hostname = parsed.hostname or ""
    points: dict[str, int] = {}
    if parsed.scheme.lower() == "http":
        points["url_insecure_transport"] = 10
    if hostname.lower() in SHORTENER_HOSTS:
        points["url_shortener"] = 15
    try:
        ip_address(hostname)
        points["url_ip_host"] = 20
    except ValueError:
        pass
    if any(label.startswith("xn--") for label in hostname.lower().split(".")):
        points["url_punycode"] = 20
    if parsed.username is not None or parsed.password is not None:
        points["url_userinfo"] = 25
    try:
        if parsed.port is not None and parsed.port not in {80, 443}:
            points["url_nonstandard_port"] = 10
    except ValueError:
        pass

    found: list[dict[str, object]] = []
    for rule_id, title, value, detail in URL_RULES:
        if rule_id in points:
            found.append({"id": rule_id, "title": title, "points": points[rule_id], "detail": detail, "source": "rule"})
    return found


def classify_risk(score: int) -> str:
    if score >= 75:
        return "critical"
    if score >= 50:
        return "high"
    if score >= 25:
        return "medium"
    return "low"


def analyze_fraud(text: str = "", url: str | None = None, scenario: str = "message") -> dict[str, object]:
    indicators: list[dict[str, object]] = []
    for rule in MESSAGE_RULES:
        if rule.pattern.search(text):
            indicators.append({"id": rule.id, "title": rule.title, "points": rule.points, "detail": rule.detail, "source": "rule"})
    if url:
        indicators.extend(_url_indicators(url))

    score = min(100, sum(int(item["points"]) for item in indicators))
    risk = classify_risk(score)
    if scenario == "identity":
        recommendation = "No identity verdict is available. Contact the person through a previously known channel and use your agreed verification process before acting."
    elif risk in {"critical", "high"}:
        recommendation = "Pause the transaction or sign-in. Verify through a number or channel you already trust, and require a second reviewer for payment or access changes."
    elif risk == "medium":
        recommendation = "Verify the request independently before acting. Do not use the message’s own link or callback details as your only source of truth."
    else:
        recommendation = "No configured rule matched strongly. This is not proof of safety; verify unexpected requests through an independent channel."

    return {
        "analysis_type": "rule_based",
        "model_status": "not_used",
        "risk_score": score,
        "risk_category": risk,
        "indicator_count": len(indicators),
        "indicators": indicators,
        "recommendation": recommendation,
        "limitations": "Heuristic language and URL checks only. No network lookup, sender verification, attachment scanning, or media authenticity analysis is performed.",
    }
