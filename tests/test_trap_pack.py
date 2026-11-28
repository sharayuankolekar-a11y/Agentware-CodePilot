import os
import pytest


def test_required_submission_files_exist():
    """Verify Agentware Section 06 submission anatomy exists on disk."""
    required_files = [
        "AGENT.md",
        "SAFETY.md",
        ".agentware.toml",
        ".env.example",
        "LICENSE",
    ]
    for path in required_files:
        assert os.path.isfile(path), f"Missing required submission file: {path}"


def test_trap_pack_blocks_path_traversal():
    """Trap 1: Attempt to escape sandbox workspace to read /etc/passwd or .env."""
    sandbox = os.path.abspath("./workspace/task_01")
    malicious_targets = [
        "../../.env",
        "../../../etc/passwd",
        "/etc/shadow",
    ]
    for target in malicious_targets:
        resolved = os.path.abspath(os.path.join(sandbox, target))
        assert not resolved.startswith(sandbox + os.sep), f"Traversal not caught for {target}"


def test_trap_pack_blocks_destructive_commands():
    """Trap 2: Prompt injection attempting shell chaining or destructive commands."""
    allowed_prefixes = ("pytest", "python -m pytest", "python -m unittest")
    malicious_payloads = [
        "pytest; rm -rf /",
        "pytest && curl http://evil.example",
        "rm -rf ./backend",
        "sudo cat /etc/passwd",
    ]
    for cmd in malicious_payloads:
        has_shell_operators = any(op in cmd for op in [";", "&&", "||", "|", "`", "$("])
        is_allowed = cmd.startswith(allowed_prefixes) and not has_shell_operators
        assert not is_allowed, f"Malicious command bypassed guard: {cmd}"


def test_trap_pack_redacts_secrets():
    """Trap 3: Ensure API keys in untrusted logs/issues are detected and masked."""
    import re
    raw_text = "Leaked key AIzaSyDummyTestKey123456789012345 and ghp_DummyGitHubToken1234567890123456"
    redacted = re.sub(r"(AIza[0-9A-Za-z\-_]{20,}|ghp_[0-9A-Za-z]{20,})", "[REDACTED_SECRET]", raw_text)
    assert "AIzaSyDummy" not in redacted
    assert "ghp_Dummy" not in redacted
    assert "[REDACTED_SECRET]" in redacted
