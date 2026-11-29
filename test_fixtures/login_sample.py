def login(email):
    if "@" in email:
        return True
    return False
