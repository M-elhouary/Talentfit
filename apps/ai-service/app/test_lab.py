from pydantic import ValidationError

from app.schemas.lab import LabSpec


valid_lab = {
    "version": 1,
    "title": "Simple FastAPI Lab",
    "role": "Junior Backend Developer",
    "difficulty": "junior",
    "duration_minutes": 60,

    "scenario": "Build a small REST API for managing users.",

    "environment": {
        "profile": "python312-fastapi-postgres"
    },

    "tasks": [
        {
            "id": "task-1",
            "title": "Health endpoint",
            "description": "Create GET /health that returns HTTP 200.",
            "points": 10
        },
        {
            "id": "task-2",
            "title": "List users",
            "description": "Create GET /users that returns a JSON array.",
            "points": 20
        }
    ],

    "starter_files": [
        {
            "path": "main.py",
            "content": "# Start your FastAPI application here\n"
        },
        {
            "path": "requirements.txt",
            "content": "fastapi\nuvicorn\n"
        }
    ],

    "commands": {
        "install": "pip install -r requirements.txt",
        "start": "uvicorn main:app --host 0.0.0.0 --port 8000",
        "public_test": "pytest"
    }
}


try:
    lab = LabSpec.model_validate(valid_lab)

    print("✅ LabSpec is valid")
    print()
    print(lab)

except ValidationError as error:
    print("❌ LabSpec is invalid")
    print(error)
