"""Tests for Pydantic models in the AI Gateway."""
import pytest
from pydantic import ValidationError

from app.models import AskRequest, AskResponse, ErrorResponse


def test_ask_request_strips_whitespace():
    req = AskRequest(role=" dev ", topic=" linux ", question=" What is df? ")
    assert req.role == "dev"
    assert req.topic == "linux"
    assert req.question == "What is df?"


def test_blank_role_is_rejected():
    with pytest.raises(ValidationError) as exc:
        AskRequest(role="   ", topic="linux", question="hi")
    assert "must not be blank" in str(exc.value)


def test_blank_topic_is_rejected():
    with pytest.raises(ValidationError) as exc:
        AskRequest(role="dev", topic="   ", question="hi")
    assert "must not be blank" in str(exc.value)


def test_blank_question_is_rejected():
    with pytest.raises(ValidationError) as exc:
        AskRequest(role="dev", topic="linux", question="   ")
    assert "must not be blank" in str(exc.value)


def test_too_long_question_is_rejected():
    with pytest.raises(ValidationError) as exc:
        AskRequest(role="dev", topic="linux", question="x" * 4001)
    assert len(exc.value.errors()) == 1


def test_unknown_field_is_rejected():
    with pytest.raises(ValidationError) as exc:
        AskRequest(role="dev", topic="linux", question="hi", extra="nope")
    assert len(exc.value.errors()) == 1


def test_ask_response_converts_plain_dict_sources():
    resp = AskResponse(
        answer="Use df -h",
        sources=[{"title": "Linux Basics", "section": "Processes"}],
        grounded=True,
    )
    assert resp.answer == "Use df -h"
    assert resp.sources[0].title == "Linux Basics"
    assert resp.sources[0].section == "Processes"
    assert resp.grounded is True


def test_ask_response_defaults_sources_to_empty_list():
    resp = AskResponse(answer="No info", grounded=False)
    assert resp.answer == "No info"
    assert resp.sources == []
    assert resp.grounded is False


def test_error_response_required_fields():
    err = ErrorResponse(
        error="rate_limited",
        message="Too many requests",
        request_id="abc-123",
        retry_after=30,
    )
    assert err.error == "rate_limited"
    assert err.retry_after == 30


def test_error_response_works_without_retry_after():
    err = ErrorResponse(
        error="ai_service_unavailable",
        message="The AI service is down.",
        request_id="abc-123",
    )
    assert err.retry_after is None
