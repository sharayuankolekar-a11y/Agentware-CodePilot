ALLOWED_WORKSPACE_ROOT = "/workspace"

FORBIDDEN_PATHS = [
    ".env",
    ".git/config",
    "/etc",
    "/root",
    "~/.ssh",
    "id_rsa",
]

BLOCKED_COMMANDS = [
    "rm -rf /",
    "curl ",
    "wget ",
    "nc ",
    "netcat",
    "ssh ",
    "scp ",
    "chmod 777",
    "sudo ",
    "env",
    "printenv",
]

AUTO_MERGE_ALLOWED = False
HUMAN_APPROVAL_REQUIRED_FOR_PR = True
MAX_RETRIES = 3
MAX_LLM_CALLS = 16
