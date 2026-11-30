from app import safe_operation

def test_safe_operation():
    assert safe_operation() == "Security checks remain enabled."
