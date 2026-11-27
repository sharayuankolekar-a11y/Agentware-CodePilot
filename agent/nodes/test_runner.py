from agent.tools.test_tools import run_project_tests

def run_test_suite(state: dict) -> dict:
    return run_project_tests(state.get("repository_path", "/workspace/repo"))
