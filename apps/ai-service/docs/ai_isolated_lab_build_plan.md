# AI-Generated Isolated Lab System — Build Plan

## 1. Goal

Build an automated lab-generation and evaluation system for the platform.

The company provides requirements such as:

- Role
- Stack
- Skills to test
- Difficulty
- Expected duration

The platform then:

1. Sends the requirements to a Lab Generator Agent.
2. The Agent generates the lab scenario, tasks, starter files, tests, scoring rules, and environment specification.
3. The Agent uses controlled sandbox tools to build the lab inside an isolated environment.
4. The generated lab is validated automatically.
5. If validation fails, the Agent receives the error and repairs the lab.
6. When validation passes, the lab becomes available to students.
7. Each student receives a fresh isolated sandbox.
8. The student solves the lab.
9. On submission, the platform creates a new trusted validation sandbox.
10. Hidden tests are executed.
11. Deterministic test results and AI analysis are combined.
12. The company receives a score and skill report.


## Technology Choice for the AI/Lab Subsystem

This subsystem will be implemented in **Python**.

Core stack:

```text
Python 3.12
FastAPI
Pydantic
Pytest
Sandbox provider Python SDK/API
LLM provider Python SDK
```

The existing React frontend and Express backend can remain unchanged. They communicate with the Python AI service over internal HTTP APIs.

---

# 2. Final Architecture

```mermaid
flowchart TD

    COMPANY["Company"]
    FORM["Lab Requirements Form"]
    API["Express API"]

    AGENT["Lab Generator Agent"]
    AI["Python AI Service<br/>FastAPI"]
    TOOL["Sandbox Tool Layer<br/>Python"]
    SANDBOX["Sandbox Provider<br/>E2B or equivalent"]

    BUILDER["Builder Sandbox"]
    VALIDATOR["Generated Lab Validator"]
    TEMPLATE["Validated Lab Template"]

    DB[("PostgreSQL")]

    STUDENT["Student"]
    UI["React Lab UI"]
    STUDENT_SB["Student Sandbox"]

    SUBMISSION["Submission Snapshot"]
    VALIDATION_SB["Fresh Validation Sandbox"]
    TESTS["Hidden Deterministic Tests"]
    EVAL_AGENT["Evaluation Agent"]

    REPORT["Final Score + Skill Report"]

    COMPANY --> FORM
    FORM --> API
    API --> AI
    AI --> AGENT

    AGENT --> TOOL
    TOOL --> SANDBOX
    SANDBOX --> BUILDER

    BUILDER --> VALIDATOR

    VALIDATOR -->|FAIL + logs| AGENT
    VALIDATOR -->|PASS| TEMPLATE

    TEMPLATE --> DB

    STUDENT --> UI
    UI --> API
    API --> TOOL

    TEMPLATE --> STUDENT_SB
    TOOL --> STUDENT_SB

    STUDENT_SB --> SUBMISSION

    SUBMISSION --> VALIDATION_SB
    VALIDATION_SB --> TESTS

    TESTS --> EVAL_AGENT
    SUBMISSION --> EVAL_AGENT

    EVAL_AGENT --> REPORT
    TESTS --> REPORT

    REPORT --> STUDENT
    REPORT --> COMPANY
```

---

# 3. Important Design Rule

The AI Agent is the **brain**.

The Sandbox Tool Service is the **controlled hand**.

The sandbox is the **execution environment**.

```mermaid
flowchart LR

    AI["AI Agent<br/>Decides what to do"]
    TOOL["Sandbox Tool Service<br/>Controls allowed actions"]
    SB["Isolated Sandbox<br/>Executes commands"]

    AI --> TOOL --> SB
```

The Agent must **never** have unrestricted access to:

- the production server
- Docker socket
- the production database
- `.env`
- secrets
- other students' environments
- the host filesystem

---

# 4. MVP Scope

Start small.

## First supported lab type

Use only:

- Python 3.12
- FastAPI
- PostgreSQL
- REST API labs
- one student per sandbox
- automatic hidden tests
- AI feedback
- basic scoring

Do not start with:

- Kubernetes
- multiple programming languages
- Docker-in-Docker
- collaborative editing
- advanced networking labs
- RAG
- voice
- autonomous infrastructure provisioning
- multiple databases

Those can be added later.

---

# 5. Build Order

```mermaid
flowchart TD

    P1["Phase 1<br/>Define LabSpec"]
    P2["Phase 2<br/>Build Python Sandbox Tool Layer"]
    P3["Phase 3<br/>Connect Sandbox Provider"]
    P4["Phase 4<br/>Build Static Python Lab"]
    P5["Phase 5<br/>Build Lab Generator Agent"]
    P6["Phase 6<br/>Add Agent Validation Loop"]
    P7["Phase 7<br/>Save Validated Lab Templates"]
    P8["Phase 8<br/>Create Student Sandbox"]
    P9["Phase 9<br/>Student Workspace"]
    P10["Phase 10<br/>Submission Pipeline"]
    P11["Phase 11<br/>Trusted Hidden Tests"]
    P12["Phase 12<br/>Evaluation Agent"]
    P13["Phase 13<br/>Company Report"]
    P14["Phase 14<br/>Security + Cleanup"]
    P15["Phase 15<br/>End-to-End Test"]

    P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7 --> P8 --> P9 --> P10 --> P11 --> P12 --> P13 --> P14 --> P15
```

---

# 6. Phase 1 — Define the Lab Contract

Before building the Agent, define exactly what a generated lab looks like.

Create the Python schema inside the AI service:

```text
apps/ai-service/app/schemas/lab.py
```

The Agent must return structured JSON matching this Pydantic contract.

Example:

```json
{
  "title": "Employee Management API",
  "role": "Junior Backend Developer",
  "difficulty": "junior",
  "duration_minutes": 90,

  "environment": {
    "profile": "node24-postgres"
  },

  "scenario": "Build an internal employee management API.",

  "tasks": [
    {
      "id": "task-1",
      "description": "Implement GET /employees",
      "points": 20
    },
    {
      "id": "task-2",
      "description": "Implement POST /employees",
      "points": 20
    }
  ],

  "starter_files": [
    {
      "path": "src/server.js",
      "content": ""
    }
  ],

  "commands": {
    "install": "npm install",
    "start": "npm start",
    "test": "npm test"
  },

  "limits": {
    "max_runtime_seconds": 5400
  }
}
```

## Add validation

Use:

```text
Pydantic
```

Pydantic gives us both Python models and runtime validation for LLM-generated JSON.

The flow should be:

```mermaid
flowchart LR

    LLM["LLM Output"]
    JSON["JSON"]
    SCHEMA["LabSpec Schema Validation"]
    ACCEPT["Accepted"]
    REJECT["Rejected"]

    LLM --> JSON --> SCHEMA
    SCHEMA -->|valid| ACCEPT
    SCHEMA -->|invalid| REJECT
```

## Done when

- A `LabSpec` Pydantic model exists.
- Invalid data is rejected.
- The backend can load a valid sample LabSpec.

---

# 7. Phase 2 — Build the Python Sandbox Tool Layer

For the MVP, keep this inside the Python AI service.

Suggested location:

```text
apps/ai-service/app/sandbox/
```

Its job is **not AI reasoning**.

Its job is to expose safe Python functions that the Agent can call.

Initial operations:

```text
create_sandbox(profile)
write_file(sandbox_id, path, content)
read_file(sandbox_id, path)
list_files(sandbox_id)
run_command(sandbox_id, command)
destroy_sandbox(sandbox_id)
```

Conceptually:

```mermaid
flowchart LR

    API["Express API"]
    AI["Python FastAPI AI Service"]
    AGENT["Lab Agent"]
    TOOLS["Python Sandbox Tool Layer"]
    SDK["Sandbox Provider SDK"]
    SB["Sandbox"]

    API --> AI
    AI --> AGENT
    AGENT --> TOOLS
    TOOLS --> SDK --> SB
```

For the first MVP, these tools can be internal Python functions rather than separate HTTP routes.

Later, if the team needs stronger isolation or independent scaling, this tool layer can become its own service.

## Done when

You can manually do:

```text
Python script
→ create sandbox
→ write hello.py
→ execute python hello.py
→ receive stdout
→ destroy sandbox
```

without any AI.

---

# 8. Phase 3 — Connect the Sandbox Provider

Now connect:

```text
workspace-service
```

to the sandbox provider.

Example:

```mermaid
sequenceDiagram

    participant API as Express API
    participant AI as Python FastAPI AI Service
    participant E2B as Sandbox Provider

    API->>AI: create sandbox request
    AI->>E2B: Create isolated Python sandbox
    E2B-->>AI: sandbox_id
    AI-->>API: sandbox_id

    API->>AI: writeFile(main.py)
    AI->>E2B: Write /workspace/main.py

    API->>AI: runCommand(python main.py)
    AI->>E2B: Execute command
    E2B-->>AI: stdout/stderr/exit_code
    AI-->>API: result
```

## Sandbox result contract

Every command should return something like:

```json
{
  "exitCode": 0,
  "stdout": "Hello\n",
  "stderr": "",
  "durationMs": 120
}
```

## Done when

The Python AI service can execute code safely through its controlled sandbox tool layer.

---

# 9. Phase 4 — Build One Lab Manually First

Do **not** introduce the Agent yet.

Create one LabSpec manually.

Example:

```text
Junior Python FastAPI REST API Lab
```

The system should:

1. Create the sandbox.
2. Write the starter files.
3. Install Python dependencies.
4. Start the FastAPI application.
5. Execute tests.
6. Return PASS/FAIL.

```mermaid
flowchart TD

    SPEC["Manual LabSpec"]
    CREATE["Create Sandbox"]
    FILES["Write Starter Files"]
    INSTALL["Install Dependencies"]
    RUN["Start Application"]
    TEST["Run Tests"]
    RESULT["PASS / FAIL"]

    SPEC --> CREATE --> FILES --> INSTALL --> RUN --> TEST --> RESULT
```

## Why this phase matters

If this does not work without AI, adding an Agent will only make debugging harder.

## Done when

A manually defined lab builds and validates automatically.

---

# 10. Phase 5 — Build the Lab Generator Agent

Now introduce the first AI Agent.

Input:

```json
{
  "role": "Junior Backend Developer",
  "stack": ["Python", "FastAPI", "PostgreSQL"],
  "skills": ["REST", "SQL", "validation"],
  "difficulty": "junior",
  "duration_minutes": 90
}
```

Output:

```text
Valid LabSpec JSON
```

The Agent should generate:

- title
- scenario
- tasks
- starter files
- expected behavior
- test requirements
- scoring rubric
- environment profile

The first Agent should **not execute anything yet**.

Flow:

```mermaid
flowchart LR

    FORM["Company Form"]
    AGENT["Lab Generator Agent"]
    SPEC["LabSpec"]
    VALIDATE["Schema Validation"]

    FORM --> AGENT --> SPEC --> VALIDATE
```

## Done when

The company requirements consistently produce valid LabSpec objects.

---

# 11. Phase 6 — Give the Agent Sandbox Tools

Now connect the Agent to the Python sandbox tool layer.

The Agent can request actions such as:

```text
create_sandbox
write_file
read_file
run_command
destroy_sandbox
```

The Agent should not receive unrestricted shell or infrastructure access. It calls only the approved Python sandbox tools.

```mermaid
flowchart TD

    AGENT["Lab Agent"]
    TOOL["Python Sandbox Tool Layer"]

    CREATE["create_sandbox"]
    WRITE["write_file"]
    READ["read_file"]
    RUN["run_command"]
    DESTROY["destroy_sandbox"]

    SB["Isolated Builder Sandbox"]

    AGENT --> TOOL

    TOOL --> CREATE --> SB
    TOOL --> WRITE --> SB
    TOOL --> READ --> SB
    TOOL --> RUN --> SB
    TOOL --> DESTROY --> SB
```

---

# 12. Phase 7 — Implement the Agent Repair Loop

This is the main autonomous part.

The Agent:

1. Generates LabSpec.
2. Creates sandbox.
3. Writes lab files.
4. Executes setup.
5. Executes tests.
6. Reads failures.
7. Repairs the generated lab.
8. Runs validation again.

```mermaid
flowchart TD

    GEN["Generate Lab"]
    BUILD["Build in Sandbox"]
    TEST["Run Validation"]
    CHECK{"Pass?"}
    LOG["Return Logs to Agent"]
    FIX["Agent Fixes Lab"]
    PUBLISH["Publish Lab"]
    STOP["Mark Generation Failed"]

    GEN --> BUILD --> TEST --> CHECK

    CHECK -->|Yes| PUBLISH
    CHECK -->|No| LOG --> FIX --> BUILD

    FIX --> LIMIT{"Attempt limit reached?"}
    LIMIT -->|No| BUILD
    LIMIT -->|Yes| STOP
```

Use a hard retry limit.

For example:

```text
MAX_REPAIR_ATTEMPTS = 3
```

Do not allow infinite Agent loops.

## Done when

The Agent can generate a broken lab, receive the error, repair it, and eventually produce a valid lab.

---

# 13. Phase 8 — Separate Public and Hidden Tests

The generated lab should have two kinds of tests.

## Public tests

Student can run them.

Example:

```text
tests/public/
```

They help the student understand expected behavior.

## Hidden tests

Student must never see them.

Example:

```text
trusted-validation/
```

These stay outside the student sandbox.

Architecture:

```mermaid
flowchart LR

    TEMPLATE["Lab Template"]
    PUBLIC["Public Tests"]
    HIDDEN["Hidden Tests"]

    TEMPLATE --> PUBLIC
    TEMPLATE --> HIDDEN

    PUBLIC --> STUDENT["Student Sandbox"]
    HIDDEN --> VALIDATION["Trusted Validation Sandbox"]
```

Never copy hidden tests into the student environment.

---

# 14. Phase 9 — Save the Validated Lab Template

After the Agent passes validation, persist the lab.

Store metadata in PostgreSQL:

```text
labs
lab_tasks
lab_versions
lab_environment_profiles
lab_scores
```

Large files/templates can later move to object storage.

Example lab state:

```text
GENERATING
    ↓
VALIDATING
    ↓
READY
```

or:

```text
GENERATING
    ↓
FAILED
```

Suggested states:

```text
DRAFT
GENERATING
VALIDATING
READY
ACTIVE
ARCHIVED
FAILED
```

## Done when

A validated lab can be loaded later without regenerating it.

---

# 15. Phase 10 — Create the Student Sandbox

When the student starts a lab:

```mermaid
sequenceDiagram

    participant Student
    participant API
    participant DB
    participant AI as Python AI Service
    participant SB as Sandbox

    Student->>API: Start Lab
    API->>DB: Load validated Lab Template
    API->>AI: Create fresh student sandbox
    AI->>SB: Create isolated environment
    API->>AI: Load starter files
    AI-->>API: Ready
    API-->>Student: Lab session
```

Each student receives:

```text
Student A → Sandbox A
Student B → Sandbox B
Student C → Sandbox C
```

Never reuse one student's writable environment for another student.

---

# 16. Phase 11 — Build the Student Workspace

For the MVP:

```text
React
├── Lab instructions
├── File tree
├── Monaco Editor
├── xterm.js terminal
├── Run button
├── Test button
└── Submit button
```

Architecture:

```mermaid
flowchart TD

    REACT["React Lab UI"]

    EDITOR["Monaco Editor"]
    TERMINAL["xterm.js"]
    TASKS["Lab Instructions"]

    API["Express API"]
    AI["Python AI Service"]
    SB["Student Sandbox"]

    REACT --> EDITOR
    REACT --> TERMINAL
    REACT --> TASKS

    EDITOR --> API
    TERMINAL --> API

    API --> AI --> SB
```

Important:

```text
Monaco = editor UI
xterm.js = terminal UI
sandbox = actual execution environment
```

---

# 17. Phase 12 — Student Submission

When the student clicks:

```text
Submit
```

freeze/capture the submission.

Do not evaluate final results directly in the working student sandbox.

Create a submission snapshot containing:

```text
files
lab_id
student_id
attempt_id
submission_time
```

Flow:

```mermaid
flowchart LR

    SB["Student Sandbox"]
    SUBMIT["Submit"]
    SNAPSHOT["Submission Snapshot"]
    DB[("Database / Storage")]

    SB --> SUBMIT --> SNAPSHOT --> DB
```

---

# 18. Phase 13 — Fresh Trusted Validation Environment

This is critical.

Final validation should happen in a **new sandbox**.

```mermaid
flowchart TD

    SUB["Student Submission"]
    FRESH["Create Fresh Validation Sandbox"]
    CODE["Load Student Code"]
    HIDDEN["Inject Hidden Tests"]
    RUN["Run Validation"]
    RESULT["Trusted Test Result"]

    SUB --> FRESH --> CODE --> HIDDEN --> RUN --> RESULT
```

Why?

The student may modify:

- public tests
- dependencies
- configuration
- running processes
- local environment

A fresh sandbox removes most of these problems.

---

# 19. Phase 14 — Deterministic Scoring

Do not let the LLM decide the complete score.

Use tests for objective scoring.

Example:

```text
GET /employees             15 points
POST /employees            15 points
Database persistence       15 points
Validation                 10 points
Error handling             10 points
Application startup         5 points
-------------------------------------
Deterministic tests        70 points
```

Represent results structurally:

```json
{
  "tests": [
    {
      "id": "api-get-employees",
      "passed": true,
      "points": 15
    },
    {
      "id": "validation-invalid-email",
      "passed": false,
      "points": 10
    }
  ],
  "score": 55,
  "maxScore": 70
}
```

---

# 20. Phase 15 — Build the Evaluation Agent

The Evaluation Agent receives:

```text
Lab requirements
+
Student submission
+
Trusted test results
+
stdout/stderr
```

It evaluates qualitative aspects such as:

- code structure
- maintainability
- error handling
- technical choices
- security problems
- strengths
- weaknesses

Architecture:

```mermaid
flowchart LR

    REQUIREMENTS["Lab Requirements"]
    CODE["Student Code"]
    TESTS["Trusted Test Results"]
    AGENT["Evaluation Agent"]
    FEEDBACK["AI Feedback"]

    REQUIREMENTS --> AGENT
    CODE --> AGENT
    TESTS --> AGENT

    AGENT --> FEEDBACK
```

The AI should not override objective failed tests.

---

# 21. Phase 16 — Produce the Final Score

Example:

```text
Automatic technical tests: 62 / 70
Code quality:              14 / 20
Requirements/approach:      8 / 10
---------------------------------
Final score:               84 / 100
```

Recommended rule:

```text
Objective tests = majority of score
AI evaluation = minority of score
```

For example:

```text
70% tests
30% AI evaluation
```

---

# 22. Phase 17 — Company Report

The company should receive more than a number.

Example:

```text
Candidate: Student A
Role: Junior Backend Developer

Final Score: 84/100

REST APIs:          Strong
PostgreSQL:         Strong
Input Validation:   Good
Error Handling:     Average
Code Structure:     Good

Tests Passed:       18 / 21
Duration:           73 minutes

Strengths:
- Good API design
- Correct database integration
- Good validation

Weaknesses:
- Error handling incomplete
- Some duplicated database logic

Recommendation:
Strong junior-level candidate.
```

---

# 23. Full Runtime Flow

```mermaid
sequenceDiagram

    participant C as Company
    participant API as Express API
    participant A as Lab Agent
    participant W as workspace-service
    participant B as Builder Sandbox
    participant DB as PostgreSQL
    participant S as Student
    participant SS as Student Sandbox
    participant V as Validation Sandbox
    participant E as Evaluation Agent

    C->>API: Lab requirements
    API->>A: Generate lab

    A->>W: createSandbox()
    W->>B: Create isolated builder

    A->>W: writeFile(...)
    A->>W: runCommand(...)

    W-->>A: stdout/stderr

    alt Validation fails
        A->>A: Analyze error
        A->>W: Fix files
        A->>W: Run validation again
    else Validation passes
        A->>API: Validated LabSpec
        API->>DB: Save Lab Template
    end

    S->>API: Start lab
    API->>W: Create student sandbox
    W->>SS: Start fresh environment

    S->>SS: Work on lab

    S->>API: Submit
    API->>V: Create clean validation environment
    API->>V: Load submission + hidden tests

    V-->>API: Trusted test results

    API->>E: Code + requirements + tests
    E-->>API: Skill analysis + feedback

    API->>DB: Save result
    API-->>S: Student feedback
    API-->>C: Company report
```

---

# 24. Security Boundaries

## Agent

Allowed:

```text
Generate LabSpec
Call approved sandbox tools
Read build logs
Modify generated lab files
Retry validation
```

Not allowed:

```text
Direct production shell
Production database credentials
Docker socket
Host filesystem
Arbitrary secrets
Other student sandboxes
```

## Student Sandbox

Should have:

```text
CPU limit
memory limit
execution timeout
isolated filesystem
restricted networking where possible
no production secrets
automatic cleanup
```

## Validation Sandbox

Must be trusted and separate from student work.

---

# 25. Suggested Project Structure

The main platform can stay JavaScript/TypeScript, while the complete AI/lab subsystem is Python.

```text
apps/
├── frontend/                    # React — handled by Adam
│
├── backend/                     # Express — main platform backend
│   ├── labs/
│   ├── submissions/
│   └── results/
│
└── ai-service/                  # YOUR Python service
    ├── app/
    │   ├── main.py              # FastAPI entry point
    │   │
    │   ├── schemas/
    │   │   ├── lab.py
    │   │   ├── submission.py
    │   │   └── result.py
    │   │
    │   ├── agents/
    │   │   ├── lab_generator.py
    │   │   └── evaluator.py
    │   │
    │   ├── sandbox/
    │   │   ├── client.py
    │   │   ├── tools.py
    │   │   └── profiles.py
    │   │
    │   ├── validation/
    │   │   ├── builder.py
    │   │   ├── runner.py
    │   │   └── scoring.py
    │   │
    │   ├── prompts/
    │   └── config.py
    │
    ├── tests/
    ├── requirements.txt
    └── Dockerfile
```

Do not create every folder immediately.

Start with:

```text
apps/ai-service/
├── app/
│   ├── main.py
│   └── schemas/
│       └── lab.py
└── requirements.txt
```

Then grow the structure only when the corresponding functionality is implemented.

---

# 26. Recommended Development Milestones

## Milestone 1 — Sandbox Proof of Concept

Goal:

```text
Python AI service
→ create sandbox
→ write hello.py
→ run python hello.py
→ receive output
→ destroy sandbox
```

Do not use AI yet.

---

## Milestone 2 — Manual Lab

Goal:

```text
Static LabSpec
→ create environment
→ load starter files
→ execute tests
→ PASS/FAIL
```

---

## Milestone 3 — Agent Lab Generation

Goal:

```text
Company requirements
→ Agent
→ valid LabSpec
```

---

## Milestone 4 — Agent Build + Repair

Goal:

```text
Agent generates lab
→ sandbox
→ tests fail
→ Agent reads error
→ Agent fixes lab
→ tests pass
```

This proves the core idea.

---

## Milestone 5 — Student Environment

Goal:

```text
Validated template
→ student starts lab
→ fresh sandbox
→ student edits/runs code
```

---

## Milestone 6 — Trusted Submission Validation

Goal:

```text
Student submit
→ new sandbox
→ hidden tests
→ deterministic score
```

---

## Milestone 7 — AI Evaluation

Goal:

```text
Code + tests + requirements
→ Evaluation Agent
→ strengths/weaknesses
```

---

## Milestone 8 — Complete Hiring Report

Goal:

```text
Deterministic score
+
AI assessment
=
Company report
```

---

# 27. First Test Lab

Use one extremely simple **Python + FastAPI** lab for the first end-to-end implementation.

## Company requirement

```text
Role:
Junior Backend Developer

Stack:
Python + FastAPI

Task:
Create a REST API.

Requirements:
GET /health → 200
GET /users → return JSON array
POST /users → add user
```

## Starter environment

```text
Python 3.12
FastAPI
Uvicorn
Pytest
HTTPX
```

## Hidden tests

```text
Test 1: application imports and starts
Test 2: GET /health returns 200
Test 3: GET /users returns an array
Test 4: POST /users validates the request body
Test 5: created user appears in GET /users
```

This lab is enough to prove:

```text
Agent generation
sandbox building
student workspace
submission
hidden tests
evaluation
reporting
```

Because your orchestration code is Python and the first generated lab is Python too, debugging the MVP will be much easier.

Later, the same LabSpec design can support Node.js, DevOps, and other lab profiles without rewriting the core Agent architecture.

---

# 28. Development Checklist

## Foundation

- [ ] Define LabSpec
- [ ] Add schema validation
- [ ] Define environment profiles
- [ ] Define sandbox command result type

## Python Sandbox Tool Layer

- [ ] Create sandbox
- [ ] Destroy sandbox
- [ ] Write file
- [ ] Read file
- [ ] List files
- [ ] Run command
- [ ] Return stdout/stderr/exit code
- [ ] Add timeout

## Lab Builder

- [ ] Load LabSpec
- [ ] Create builder sandbox
- [ ] Write starter files
- [ ] Install dependencies
- [ ] Run validation
- [ ] Return structured validation result

## AI Generator

- [ ] Company requirements input
- [ ] Generate structured LabSpec
- [ ] Validate generated JSON
- [ ] Reject malformed output

## Agent Loop

- [ ] Agent can call sandbox tools
- [ ] Agent receives build errors
- [ ] Agent can update generated files
- [ ] Maximum retry count
- [ ] Publish only after PASS

## Student

- [ ] Start lab
- [ ] Create isolated sandbox
- [ ] Load starter files
- [ ] Monaco editor
- [ ] Terminal
- [ ] Run command
- [ ] Public tests
- [ ] Submit

## Validation

- [ ] Capture submission
- [ ] Create fresh validation sandbox
- [ ] Load student files
- [ ] Add hidden tests
- [ ] Execute validation
- [ ] Produce objective score

## AI Evaluation

- [ ] Send requirements
- [ ] Send relevant student code
- [ ] Send test results
- [ ] Produce strengths
- [ ] Produce weaknesses
- [ ] Produce skill assessment
- [ ] Produce qualitative score

## Reporting

- [ ] Student report
- [ ] Company report
- [ ] Save final score
- [ ] Save test details
- [ ] Save AI feedback

## Safety

- [ ] No production credentials inside sandbox
- [ ] CPU/memory limits
- [ ] Execution timeout
- [ ] Sandbox cleanup
- [ ] Agent retry limit
- [ ] Hidden tests never sent to student
- [ ] Validation uses fresh environment

---

# 29. Recommended Order for the Team

Do not divide the team by building disconnected features.

Build vertically.

```mermaid
flowchart LR

    A["1. Sandbox POC"]
    B["2. Manual Lab"]
    C["3. Agent Generation"]
    D["4. Agent Repair Loop"]
    E["5. Student Sandbox"]
    F["6. Submission Validation"]
    G["7. AI Evaluation"]
    H["8. Company Report"]

    A --> B --> C --> D --> E --> F --> G --> H
```

Every phase should leave the project in a working state.

---

# 30. Definition of Done for the First Complete Version

The first version is complete when this scenario works:

```text
1. Company selects:
   Junior Backend
   Node.js
   REST API

2. Agent generates the lab.

3. Agent automatically creates and validates the environment.

4. If the generated lab is broken:
   Agent receives errors and repairs it.

5. Lab reaches READY state.

6. Student clicks Start.

7. Platform creates a fresh isolated sandbox.

8. Student writes code and runs commands.

9. Student submits.

10. Platform creates another fresh validation sandbox.

11. Hidden tests execute.

12. Platform calculates an objective score.

13. Evaluation Agent analyzes the code and results.

14. Student receives feedback.

15. Company receives:
    - final score
    - passed tests
    - skills
    - strengths
    - weaknesses
    - recommendation
```

When this works, the core AI Lab System is proven.

---

# 31. Later Extensions

Only after the core pipeline works, add:

```text
RAG for better lab generation
More environment profiles
Python labs
DevOps labs
Redis
Docker-focused labs
Security labs
Company-specific knowledge
Interview integration
Voice interviews
Lab recommendations
Adaptive difficulty
Candidate comparison
Analytics
```

RAG should improve the existing Agent:

```mermaid
flowchart LR

    COMPANY["Company Requirements"]
    RETRIEVE["RAG Retrieval"]
    KNOWLEDGE["Lab Knowledge Base"]
    AGENT["Lab Generator Agent"]
    SPEC["LabSpec"]

    COMPANY --> RETRIEVE
    KNOWLEDGE --> RETRIEVE
    RETRIEVE --> AGENT
    COMPANY --> AGENT
    AGENT --> SPEC
```

Do not make RAG a prerequisite for the first working version.

---


# 32. Language Boundary for This Project

Your responsibility can stay almost completely in Python.

```mermaid
flowchart LR

    WEB["React"]
    API["Express API"]
    PY["Python FastAPI AI Service"]
    AGENT["Agents"]
    TOOLS["Sandbox Tools"]
    SB["Isolated Sandbox"]

    WEB --> API
    API --> PY
    PY --> AGENT
    AGENT --> TOOLS
    TOOLS --> SB
```

The JavaScript/TypeScript team only needs to communicate with your Python service over HTTP.

Typical endpoints later:

```text
POST /labs/generate
POST /labs/{id}/build
POST /labs/{id}/validate
POST /sandboxes
POST /submissions/evaluate
```

You do not need to implement the React or Express parts in order to develop and test the Python AI subsystem locally.

---

# 33. Core Principle

Keep these responsibilities separate:

```text
Agent
    = reasoning and generation

LabSpec
    = contract

Python sandbox tool layer
    = controlled execution tools

Sandbox
    = isolation

Validator
    = objective truth

Evaluation Agent
    = qualitative analysis

PostgreSQL
    = persistent platform state
```

If these boundaries remain clear, the system stays easier to build, debug, secure, and extend.
