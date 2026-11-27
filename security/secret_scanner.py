import re

SECRET_PATTERNS = {
    "GitHub Token": r"gh[pousr]_[A-Za-z0-9_]{20,}",
    "OpenAI / Anthropic / Gemini Key": r"(sk-|AIza)[A-Za-z0-9-_]{20,}",
    "AWS Access Key": r"AKIA[0-9A-Z]{16}",
    "Generic Secret Assignment": r"(?i)(api_key|secret|password|token)\s*=\s*[\"\'][^\"\']{8,}[\"\']",
    "Private Key Block": r"-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----",
}

def scan_for_secrets(content: str) -> dict:
    findings = [label for label, pat in SECRET_PATTERNS.items() if re.search(pat, content or "")]
    return {"has_secrets": len(findings) > 0, "findings": findings}

def redact_secrets(content: str) -> str:
    redacted = content or ""
    for pat in SECRET_PATTERNS.values():
        redacted = re.sub(pat, "[REDACTED_SECRET]", redacted)
    return redacted
