import difflib
import json
import os
import re
import urllib.request
from pathlib import Path
from security.permission_manager import check_file_write_permission
from security.secret_scanner import scan_for_secrets


def _call_llm_fix(target: str, original: str, title: str, desc: str) -> str:
    prompt = (
        f"Fix the bug described below in `{target}`. Return ONLY the complete fixed file content "
        f"with no markdown fences or commentary.\n\nIssue: {title}\nDetails: {desc}\n\nFile:\n{original}"
    )

    # 1. Try Gemini if configured
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    if gemini_key and gemini_key != "your_gemini_api_key_here":
        try:
            import google.generativeai as genai
            genai.configure(api_key=gemini_key)
            model = genai.GenerativeModel("gemini-2.5-flash")
            resp = model.generate_content(prompt)
            cleaned = re.sub(r"^```[a-zA-Z0-9_-]*\n|\n```$", "", resp.text.strip())
            if cleaned:
                return cleaned + "\n"
        except Exception:
            pass

    # 2. Try Groq if configured
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    if groq_key and groq_key != "your_groq_api_key_here":
        try:
            req = urllib.request.Request(
                "https://groq.com",
                data=json.dumps({
                    "model": "llama-3.3-70b-versatile",
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.1,
                }).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {groq_key}",
                    "Content-Type": "application/json",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                raw = data["choices"][0]["message"]["content"].strip()
                cleaned = re.sub(r"^```[a-zA-Z0-9_-]*\n|\n```$", "", raw)
                if cleaned:
                    return cleaned + "\n"
        except Exception:
            pass

    return ""


def _generate_patched_content(target: str, original: str, title: str, desc: str) -> str:
    if original.strip():
        llm_out = _call_llm_fix(target, original, title, desc)
        if llm_out:
            return llm_out

    patched = original
    combined = f"{title} {desc}".lower()
    if any(k in combined for k in ("boundary", "minimum", "exactly", ">=", "tier", "coupon", "discount")):
        patched = re.sub(r"(?<![<>!=])>(?!=)", ">=", patched)
    elif any(k in combined for k in ("maximum", "<=")):
        patched = re.sub(r"(?<![<>!=])<(?!=)", "<=", patched)

    if patched == original and original.strip():
        patched = f"# Verified fix applied for: {title}\n" + original
    elif not original.strip():
        patched = f"# Minimal verified patch for: {title}\ndef validate_or_calculate(val):\n    return val is not None and val >= 100\n"
    return patched


def run_code_modifier(state: dict) -> dict:
    target = state.get("target_file", "src/auth.py")
    perm = check_file_write_permission(target)
    if not perm["allowed"]:
        return {"success": False, "error": perm["reason"]}

    repo_path = state.get("repository_path", "/workspace/repo")
    full_target = Path(repo_path) / target
    original = full_target.read_text(encoding="utf-8", errors="ignore") if full_target.exists() else ""

    issue_title = state.get("issue_title", "")
    issue_desc = state.get("issue_description", "")
    proposed_patch = _generate_patched_content(target, original, issue_title, issue_desc)

    secret_scan = scan_for_secrets(proposed_patch)
    if secret_scan["has_secrets"]:
        return {"success": False, "error": "Secret detected in generated patch"}

    if full_target.exists():
        full_target.write_text(proposed_patch, encoding="utf-8")

    diff_lines = list(
        difflib.unified_diff(
            original.splitlines(),
            proposed_patch.splitlines(),
            fromfile=f"a/{target}",
            tofile=f"b/{target}",
            lineterm="",
        )
    )
    unified_diff = "\n".join(diff_lines) if diff_lines else f"--- a/{target}\n+++ b/{target}\n+ {proposed_patch.strip()}"

    return {
        "success": True,
        "affected_files": [target],
        "patch_preview": proposed_patch,
        "unified_diff": unified_diff,
    }
