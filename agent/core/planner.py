def create_execution_plan(state: dict) -> list:
    return [
        {"step": 1, "stage": "Investigator", "action": "Scan workspace files safely"},
        {"step": 2, "stage": "Analyzer", "action": "Analyze root cause with security system prompt"},
        {"step": 3, "stage": "Modifier", "action": "Generate minimal patch & pass secret/permission checks"},
        {"step": 4, "stage": "Testing", "action": "Execute test suite in isolated sandbox"},
        {"step": 5, "stage": "Verifier", "action": "Verify green tests & prepare human-gated PR"},
    ]
