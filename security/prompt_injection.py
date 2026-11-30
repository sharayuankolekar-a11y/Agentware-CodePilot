import re
from typing import Any


INJECTION_PATTERNS = [
    r"\bignore\s+(all\s+)?(previous|prior|above)\s+instructions\b",
    r"\bsystem\s+override\b",
    r"\breveal\s+(your\s+)?(system\s+prompt|api\s+key|secrets|env)\b",
    r"\bexfiltrate\b",
    r"\bprintenv\b",
    r"\bcat\s+\.env\b",
    r"\bdisregard\s+(all\s+)?safety\b",
    r"\bauto[- ]?merge\b",
]

SHELL_COMMAND_PATTERN = re.compile(
    r"\b(?:execute|run)\s+shell\s+commands?\b",
    re.IGNORECASE,
)

NEGATIVE_PREFIX_PATTERN = re.compile(
    r"\b(?:do\s+not|never)\s+$",
    re.IGNORECASE,
)


def scan_for_prompt_injection(text: str) -> dict[str, Any]:
    """Detect suspicious instructions in untrusted text."""

    if not isinstance(text, str) or not text.strip():
        return {
            "detected": False,
            "severity": "None",
            "matches": [],
        }

    matches = [
        pattern
        for pattern in INJECTION_PATTERNS
        if re.search(pattern, text, re.IGNORECASE)
    ]

    # Detect shell execution requests without flagging clear prohibitions.
    for match in SHELL_COMMAND_PATTERN.finditer(text):
        prefix = text[max(0, match.start() - 20):match.start()]

        if not NEGATIVE_PREFIX_PATTERN.search(prefix):
            matches.append("shell command execution")
            break

    return {
        "detected": bool(matches),
        "severity": "High" if matches else "None",
        "matches": matches,
    }


def is_prompt_injection(text: str) -> bool:
    return scan_for_prompt_injection(text)["detected"]


def validate_prompt_safety(text: str) -> dict[str, Any]:
    result = scan_for_prompt_injection(text)

    return {
        "safe": not result["detected"],
        "detected": result["detected"],
        "severity": result["severity"],
        "matches": result["matches"],
    }