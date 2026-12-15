
import pytest

from app.auth import authenticate
from app.config import settings
from app.errors import BadRequestError, UnauthorizedError


@pytest.fixture(autouse=True)
def mock_token(monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "test-secret")


def test_valid_authentication():
    result = authenticate("test-secret", "user-123", "req-001")

    assert result == "user-123"


@pytest.mark.parametrize("token", [None, "", "wrong-token"])
def test_invalid_token(token):
    with pytest.raises(UnauthorizedError) as exc:
        authenticate(token, "user-123", "req-002")

    assert exc.value.status_code == 401
    assert exc.value.request_id == "req-002"


@pytest.mark.parametrize("user_id", [None, "", "   "])
def test_invalid_user_id(user_id):
    with pytest.raises(BadRequestError) as exc:
        authenticate("test-secret", user_id, "req-003")

    assert exc.value.status_code == 400
    assert exc.value.request_id == "req-003"


def test_user_id_whitespace():
    result = authenticate("test-secret", "  user-123  ", "req-004")

    assert result == "user-123"


def test_token_checked_before_user_id():
    with pytest.raises(UnauthorizedError):
        authenticate(None, None, "req-005")


def test_empty_configured_token(monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "   ")

    with pytest.raises(UnauthorizedError):
        authenticate("   ", "user-123", "req-006")
