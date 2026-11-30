from app import validate_email

def test_valid_email():
    assert validate_email("user@example.com") is True

def test_empty_email():
    assert validate_email("") is False

def test_invalid_email():
    assert validate_email("invalid") is False

def test_missing_domain():
    assert validate_email("user@") is False
