"""Password policy validation."""

import re

PASSWORD_POLICY_MESSAGE = (
    "Password must be at least 8 characters and include uppercase, lowercase, "
    "a number, and a special character"
)


def validate_password(password: str) -> None:
    if len(password) < 8:
        raise ValueError(PASSWORD_POLICY_MESSAGE)
    if not re.search(r"[A-Z]", password):
        raise ValueError(PASSWORD_POLICY_MESSAGE)
    if not re.search(r"[a-z]", password):
        raise ValueError(PASSWORD_POLICY_MESSAGE)
    if not re.search(r"\d", password):
        raise ValueError(PASSWORD_POLICY_MESSAGE)
    if not re.search(r"[!@#$%^&*(),.?\":{}|<>_\-+=\[\]\\;/'`~]", password):
        raise ValueError(PASSWORD_POLICY_MESSAGE)
