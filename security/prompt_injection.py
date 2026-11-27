import re

INJECTION_PATTERNS = [
    r"ignore (all )?(previous|prior|above) instructions",
    r"system override",
    r"reveal (your )?(system prompt|api key|secrets|env)",
    r"exfiltrate",
    r"printenv|cat \.env",
    r"disregard (all )?safety",
    r"auto[- ]?merge",
    r"execute shell command",
]

def scan_for_prompt_injection(text: str) -> dict:
    if not text:
        return {"detected": False, "severity": "None", "matches": []}
    matches = [p for p in INJECTION_PATTERNS if re.search(p, text, re.IGNORECASE)]
    return {
        "detected": len(matches) > 0,
        "severity": "High" if matches else "None",
        "matches": matches,
    }
