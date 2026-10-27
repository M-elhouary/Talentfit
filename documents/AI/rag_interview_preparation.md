# RAG Interview Preparation Assistant

## 1. Project idea

The RAG feature helps students prepare for technical interviews by giving them a clear list of topics to review and an AI assistant that explains concepts when they need help.

For the first version, the goal is to keep the experience simple and achievable within the project deadline. The student chooses an interview role (for example, **Junior DevOps Engineer**), reviews the suggested topics, opens a topic they do not understand, and asks follow-up questions. The assistant uses relevant technical reference material to produce its answers and cites sources when available.


## 2. Three core capabilities

### Capability 1: Interview preparation checklist

Present a clear checklist of topics the student should know for a selected interview role.

Example topics for a Junior DevOps Engineer:

- Linux fundamentals
- Networking fundamentals
- Git and version control
- Docker and containers
- CI/CD pipelines
- Cloud fundamentals
- Infrastructure as Code
- Monitoring and logging
- Kubernetes fundamentals

Topics can be grouped by importance, such as **Essential**, **Important**, and **Further study**. The checklist is curated for the role rather than generated from scratch every time.

### Capability 2: Ask questions and get grounded explanations

The student opens a topic and can ask questions in their own words, such as:

- "Can you explain Docker images and containers simply?"
- "Can you give me a practical example?"
- "What is the difference between TCP and UDP?"
- "Can you explain that another way?"

The RAG service searches the technical knowledge base for relevant passages and gives those passages to the language model as context. The model uses that context to create an answer. The response should include source references when available.

### OPTIONAL Capability 3: Track reviewed topics

Students can mark topics as reviewed and revisit them later. The application can show which topics have been reviewed and which remain.

This status is ordinary application data. It belongs in the main application database and does not require RAG or vector search.

## 3. How the feature is structured

The feature has two main parts: the **interview preparation guide** and the **RAG learning assistant**.

### Interview preparation guide

The guide contains role-specific topics, descriptions, and optionally an importance level. For the MVP, these can be written and curated manually. The main backend retrieves the guide and saves each student's reviewed status.

### RAG learning assistant

The RAG assistant answers technical questions using a knowledge base of relevant documentation and learning material. At a high level, the flow is:

1. The student asks a question in the frontend.
2. The main backend checks the student's access and forwards the question to the AI service.
3. The RAG service searches for relevant passages in its technical knowledge base.
4. The relevant passages and student question are sent to the language model.
5. The model generates an answer based on the retrieved context.
6. option -> The answer and available source references are returned to the frontend.

RAG means **Retrieval-Augmented Generation**: retrieve relevant information, add it as context, and use a language model to generate an answer.

## 4. How data should be stored

The RAG knowledge store and the main application database serve different purposes, but they do not have to be separate database servers.

### Main application database

Store application data such as:

- Student accounts and profiles
- Interview roles and their topic checklists
- Topic descriptions and importance levels
- Per-student reviewed-topic status

### RAG knowledge store

Store or index the technical material used to answer questions, including:

- Document chunks (small sections of source documents)
- Embeddings for semantic search
- Metadata such as document title, URL, topic, and section

Possible:

- **PostgreSQL + pgvector:** a good option if the project already uses PostgreSQL and the team can enable `pgvector`.


## 5. folder structure

```text
ai-service/
├── app/
│   ├── main.py
│   ├── config.py
│   └── rag/
│       ├── ingest.py
│       ├── retriever.py
│       ├── pipeline.py
│       └── prompts.py
├── documents/
│   └── devops/
│       ├── linux.txt
│       ├── networking.txt
│       ├── docker.txt
│       └── cicd.txt
├── requirements.txt
├── Dockerfile
├── .env.example
└── .gitignore
```

### Folder and file responsibilities

- `app/main.py`: FastAPI application and HTTP endpoints.
- `app/config.py`: reads configuration from environment variables.
- `app/rag/ingest.py`: loads documents, splits them into chunks, creates embeddings, and adds them to the chosen vector store.
- `app/rag/retriever.py`: searches for passages relevant to a student's question.
- `app/rag/pipeline.py`: coordinates retrieval, prompt construction, and the language-model call.
- `app/rag/prompts.py`: holds the instructions used to guide answer generation.
- `documents/`: curated technical learning material used by RAG.
- `requirements.txt`: Python dependencies.
- `Dockerfile`: instructions for building the AI service container.
- `.env.example`: documents required environment variables without containing real secrets.
- `.gitignore`: excludes `.env`, local secrets, and generated local data that should not be committed.

If PostgreSQL with `pgvector` is chosen, the vector data can be stored in the existing PostgreSQL service, so a local Chroma directory is not needed.

## 6. Proposed service integration

The AI service can run as a Python/FastAPI service, for example on port `8000`. The main backend calls it using HTTP. The exact port and service names should match the team's Docker Compose configuration.

Keep responsibilities separate:

- **Frontend:** shows the checklist, topic content, chat interface, answer sources, and reviewed status.
- **Main backend:** handles authentication, roles/topics, permissions, and reviewed-topic records; forwards learning questions to the AI service.
- **AI/RAG service:** retrieves relevant technical passages and generates answers.
- **Main database:** stores application records.
- **Vector store:** supports semantic retrieval over the technical knowledge base.

The main backend must enforce access permissions. The language model should not be responsible for deciding whether a student is allowed to access data.

## 7. MVP scope and exclusions

### Include in the MVP

- One supported role to start, such as Junior DevOps Engineer.
- A curated checklist of interview topics.
- A technical question-and-answer endpoint using RAG.
- Source references where available.
- Mark-as-reviewed functionality saved in the main application database.
- A simple persistent vector store.

### Leave for later

-maybe  Voice-based interviews
- Supporting many roles before the knowledge base is ready

## 8. Immediate implementation order

1. Agree on the Python/FastAPI service setup and how the main backend will call it.
2. Prepare a small set of reliable technical documents for the first role.
3. Build document ingestion and retrieval, and test whether relevant passages are found.
4. Generate answers using the retrieved passages and return source metadata.
5. Connect the checklist and reviewed-topic status to the main application backend and database.
6. Test end-to-end with realistic student questions, including questions that the knowledge base cannot answer. In those cases, the assistant should acknowledge limited source support rather than inventing citations.

**Main principle:** keep the checklist and progress tracking simple application features, and use RAG specifically for technical explanations grounded in source material.
