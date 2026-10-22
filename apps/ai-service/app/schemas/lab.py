from typing import Literal

from pydantic import BaseModel, Field


class Environment(BaseModel):
    profile: Literal["python312-fastapi-postgres"]


class LabTask(BaseModel):
    id: str
    title: str
    description: str
    points: int = Field(gt=0)


class LabFile(BaseModel):
    path: str
    content: str


class LabCommands(BaseModel):
    install: str
    start: str
    public_test: str


class LabSpec(BaseModel):
    version: Literal[1]

    title: str
    role: str

    difficulty: Literal[
        "beginner",
        "junior",
        "intermediate",
        "advanced",
    ]

    duration_minutes: int = Field(gt=0)

    scenario: str

    environment: Environment

    tasks: list[LabTask]

    starter_files: list[LabFile]

    commands: LabCommands
