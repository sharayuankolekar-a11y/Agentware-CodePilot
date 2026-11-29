import pytest

from agent.nodes.code_modifier import (
    validate_relative_path,
    parse_json_response,
    validate_patch,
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
    response = '{"file": "sample.py", "new_content": "print(1)", "explanation": "Test"}'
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