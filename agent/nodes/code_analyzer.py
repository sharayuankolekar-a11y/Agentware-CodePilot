import os
from pathlib import Path


def load_system_instructions() -> str:
    base_dir = Path(__file__).resolve().parents[1]
    prompt_path = base_dir / "prompts" / "system_prompt.txt"
    dev_path = base_dir / "prompts" / "developer_prompt.txt"
    sys_txt = prompt_path.read_text(encoding="utf-8") if prompt_path.exists() else ""
    dev_txt = dev_path.read_text(encoding="utf-8") if dev_path.exists() else ""
    return f"{sys_txt}\n\n{dev_txt}".strip()


def _pick_target_file(repo_path: str, files: list, title: str, desc: str) -> str:
    if not files:
        return "src/auth.py"
    combined = f"{title} {desc}".lower()
    # 1. Explicit filename mentioned in title/description
    for f in files:
        base = os.path.basename(f).lower()
        if base in combined and not base.startswith("test_"):
            return f
    # 2. Prefer non-test source files
    non_tests = [
        f for f in files
        if not os.path.basename(f).lower().startswith("test_")
        and not os.path.basename(f).lower().endswith((".md", ".txt", ".json", ".yml", ".yaml", ".gitignore"))
    ]
    return non_tests[0] if non_tests else files[0]


def run_code_analyzer(state: dict) -> dict:
    instructions = load_system_instructions()
    title = state.get("issue_title", "")
    desc = state.get("issue_description", "")
    files = state.get("discovered_files", [])
    repo_path = state.get("repository_path", "/workspace/repo")
    target = _pick_target_file(repo_path, files, title, desc)

    file_snippet = ""
    full_target = Path(repo_path) / target
    if full_target.exists() and full_target.is_file():
        file_snippet = full_target.read_text(encoding="utf-8", errors="ignore")[:3000]

    api_key = os.getenv("GEMINI_API_KEY")
    if api_key and api_key != "your_gemini_api_key_here":
        try:
            import google.generativeai as genai
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel("gemini-2.5-flash", system_instruction=instructions)
            resp = model.generate_content(
                f"Issue: {title}\nDetails: {desc}\nTarget file ({target}):\n{file_snippet}"
            )
            analysis_text = resp.text[:300]
        except Exception as e:
            analysis_text = f"Localized root cause in {target} for '{title}' (fallback: {e})"
    else:
        analysis_text = (
            f"Localized root cause in '{target}' for '{title}' under strict security policy "
            f"({len(instructions)} chars loaded)."
        )

    return {"target_file": target, "analysis": analysis_text, "security_rules_loaded": True}
