from app import calculate_discount, final_price

def test_below_boundary():
    assert calculate_discount(99) == 0

def test_exact_boundary():
    assert calculate_discount(100) == 10

def test_above_boundary():
    assert calculate_discount(120) == 12

def test_final_price():
    assert final_price(100) == 90
