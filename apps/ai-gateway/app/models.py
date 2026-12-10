"""Pydantic request/response models for the AI Gateway. """

from pydantic import BaseModel, ConfigDict, Field, field_validator

class AskRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")
    role : str = Field(min_length=1, max_length=100)
    topic : str = Field(min_length=1, max_length=100)
    question : str = Field(min_length=1, max_length=4000)
    @field_validator("role", "topic", "question", mode="after")
    @classmethod
    def strip_and_check_not_blank(cls, v : str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("must not be blank")
        return v

class AskSource(BaseModel):
    title: str
    section: str | None = None


class AskResponse(BaseModel):
    answer: str
    sources: list[AskSource] = Field(default_factory=list)
    grounded: bool


class ErrorResponse(BaseModel):
    error: str
    message: str
    request_id: str
    retry_after: int | None = None
