# First milestone

## Goal

A student and a company can create accounts, complete profiles, and access their correct dashboards.

## Cards

### Architecture

| Card | Owner | Reviewer |
|---|---|---|
| Confirm monorepo structure | Jamal | All |
| Confirm API conventions | Jamal | Salah |
| Confirm database entities | Jamal | Salah |
| Confirm local Docker environment | Mohamed | Jamal |
| Create frontend application skeleton | Adam | Salah |
| Create backend application skeleton | Salah | Jamal |

### Infrastructure

| Card | Owner | Acceptance criteria |
|---|---|---|
| Docker Compose PostgreSQL | Mohamed | Database starts locally |
| Docker Compose Redis | Mohamed | Redis accepts connections |
| Environment variable template | Mohamed | No secrets committed |
| API health endpoint | Salah | `/health` returns service status |
| Frontend development setup | Adam | React app starts locally |

### Authentication

| Card | Owner | Acceptance criteria |
|---|---|---|
| User model and migration | Jamal | Migration runs successfully |
| Password hashing | Jamal | Password is never stored in plain text |
| Student registration | Salah | Student can register |
| Company registration | Salah | Company can register |
| Sign-in and sign-out | Jamal | Session is created and destroyed securely |
| Role protection middleware | Jamal | Incorrect roles receive 403 |
| Password recovery design | Jamal | Flow and token rules documented |

### Profiles

| Card | Owner | Acceptance criteria |
|---|---|---|
| Student profile model | Jamal | Required and optional fields exist |
| Student profile UI | Adam | Student can edit profile |
| Company profile model | Jamal | Company information is persisted |
| Company profile UI | Adam | Company can edit profile |
| Profile completion calculation | Salah | Required fields are checked consistently against Jamal's schema |
| Profile access tests | Jamal | Unrelated users cannot access private profiles |

## Milestone demonstration

At the end of the milestone:

1. Student registers.
2. Student signs in.
3. Student edits their profile.
4. Student sees incomplete required fields.
5. Company registers.
6. Company signs in.
7. Company edits its profile.
8. Admin can see pending company verification.
9. Student cannot access company administration.
10. Company cannot access another company's profile.