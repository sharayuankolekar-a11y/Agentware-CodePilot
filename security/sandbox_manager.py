import subprocess
from pathlib import Path


SANDBOX_IMAGE = "codepilot-sandbox:latest"

DEFAULT_TIMEOUT = 60
MAX_TIMEOUT = 300

ALLOWED_COMMAND = "python -m pytest -q"


def blocked_result(message: str) -> dict:
    return {
        "success": False,
        "blocked": True,
        "stdout": "",
        "stderr": message,
    }


def run_in_sandbox(
    command: str,
    cwd: str = ".",
    timeout: int = DEFAULT_TIMEOUT,
) -> dict:

    # 1. Exact command allowlist
    if not isinstance(command, str) or command.strip() != ALLOWED_COMMAND:
        return blocked_result(
            "Only Python pytest execution is permitted."
        )

    # 2. Validate timeout
    if (
        not isinstance(timeout, int)
        or isinstance(timeout, bool)
        or not 1 <= timeout <= MAX_TIMEOUT
    ):
        return blocked_result(
            "Timeout must be between 1 and 300 seconds."
        )

    # 3. Validate workspace
    try:
        supplied_path = Path(cwd)

        if supplied_path.is_symlink():
            return blocked_result(
                "Workspace cannot be a symbolic link."
            )

        workspace = supplied_path.resolve()

        if not workspace.is_dir():
            return blocked_result(
                "Workspace directory does not exist."
            )

    except (OSError, ValueError):
        return blocked_result("Invalid workspace directory.")

    # 4. Construct restricted Docker command
    docker_command = [
        "docker", "run", "--rm",

        "--env",
        "DATABASE_URL=sqlite:////tmp/codepilot_test.db",

        "--env",
        "CODEPILOT_REPOSITORY_PATH=/workspace",

        "--network", "none",

        "--memory", "512m",
        "--memory-swap", "512m",
        "--cpus", "1",
        "--pids-limit", "100",

        "--cap-drop=ALL",
        "--security-opt=no-new-privileges",

        "--read-only",

        "--tmpfs",
        "/tmp:rw,noexec,nosuid,size=64m",

        "--mount",
        f"type=bind,source={workspace},target=/workspace,readonly",

        "--workdir", "/workspace",
        "--user", "10001:10001",

        SANDBOX_IMAGE,

        "python", "-m", "pytest", "-q",
    ]

    # 5. Execute without a shell
    try:
        result = subprocess.run(
            docker_command,
            capture_output=True,
            text=True,
            timeout=timeout,
            shell=False,
        )

        return {
            "success": result.returncode == 0,
            "blocked": False,
            "returncode": result.returncode,
            "stdout": result.stdout,
            "stderr": result.stderr,
        }

    except subprocess.TimeoutExpired:
        return {
            "success": False,
            "blocked": False,
            "stdout": "",
            "stderr": "Docker test execution timed out.",
        }

    except FileNotFoundError:
        return blocked_result(
            "Docker executable was not found."
        )

    except subprocess.SubprocessError as error:
        return blocked_result(
            f"Docker execution failed: {error}"
        )