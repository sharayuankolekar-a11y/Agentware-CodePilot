import pytest

from agent.nodes.code_modifier import (
    validate_relative_path,
    parse_json_response,
    validate_patch,
    repair_code,
)


def test_valid_relative_path():
    result = validate_relative_path("src/sample.py")
    assert str(result) == "src/sample.py"


def test_rejects_path_traversal():
    with pytest.raises(ValueError):
        validate_relative_path("../secret.txt")


def test_rejects_absolute_path():
    with pytest.raises(ValueError):
        validate_relative_path("C:/Windows/test.py")


def test_parses_valid_json():
    response = (
        '{"file": "sample.py", '
        '"new_content": "print(1)", '
        '"explanation": "Test"}'
    )
    result = parse_json_response(response)
    assert result["file"] == "sample.py"


def test_rejects_unauthorized_file():
    patch = {
        "file": "other.py",
        "new_content": "print(1)",
        "explanation": "Test",
    }

    with pytest.raises(ValueError):
        validate_patch(patch, "sample.py")


def test_rejects_empty_code():
    patch = {
        "file": "sample.py",
        "new_content": " ",
        "explanation": "Test",
    }

    with pytest.raises(ValueError):
        validate_patch(patch, "sample.py")


def test_recovery_rejects_negative_retry_count():
    result = repair_code({
        "retry_count": -1,
        "max_retries": 2,
    })

    assert result["success"] is False
    assert result["error"] == "Invalid recovery limits"


def test_recovery_stops_at_maximum_attempts():
    result = repair_code({
        "retry_count": 2,
        "max_retries": 2,
    })

    assert result["success"] is False
    assert result["error"] == "Maximum recovery attempts reached"


def test_recovery_rejects_boolean_retry_count():
    result = repair_code({
        "retry_count": True,
        "max_retries": 2,
    })

    assert result["success"] is False
    assert result["error"] == "Invalid recovery limits"
