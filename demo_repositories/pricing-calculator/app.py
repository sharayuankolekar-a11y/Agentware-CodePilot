def calculate_discount(amount):
    if amount > 100:
        return amount * 0.10
    return 0

def final_price(amount):
    return amount - calculate_discount(amount)
