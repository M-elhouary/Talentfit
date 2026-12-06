# Database architecture

**ORM:** Prisma
**Database:** PostgreSQL
**Source of truth:** [Stitch Remix Product Specification](../product/stitch-remix-spec.md)

## Scope

The database supports Talent accounts, profiles, interview practice, conversations, and account settings. The Stitch Remix does not require company dashboards, lab workspaces, candidate submissions, opportunities, or organization management in the first release.

## Core entities

### User

Stores account identity and authentication state.

| Field | Purpose |
|---|---|
| `id` | UUID primary key |
| `email` | Unique normalized login identifier |
| `passwordHash` | Bcrypt or Argon2 password hash |
| `role` | `TALENT`, `COMPANY`, or `ADMIN` |
| `isActive` | Whether authentication is allowed |
| `emailVerified` | Whether email verification has succeeded |
| `lastLoginAt` | Last successful sign-in |
| `createdAt`, `updatedAt` | Audit timestamps |

The canonical self-registration role is `TALENT`.

### Session

Stores revocable browser sessions.

| Field | Purpose |
|---|---|
| `id` | UUID |
| `userId` | Owning user |
| `tokenHash` | SHA-256 hash of the session token |
| `expiresAt` | Session expiry |
| `revokedAt` | Optional revocation timestamp |
| `createdAt` | Session creation time |

Never store or log the raw session token.

## Talent profile

The current Prisma model is `StudentProfile`, mapped to the existing `student_profiles` table. Keep that mapping to preserve existing profile data; any rename to `TalentProfile`/`talent_profiles` requires a tested data migration.

| Field | Type | Purpose |
|---|---|---|
| `userId` | UUID, unique | One profile per Talent |
| `firstName`, `lastName` | String | Account display name |
| `careerPath` | CareerPath? | Optional career focus |
| `professionalTitle` | String? | Example: Staff Frontend |
| `availability` | String? | Optional public profile availability label |
| `location` | String? | Profile location |
| `bio` | String? | Short biography |
| `skills` | String[] | Technical skills |
| `experience` | String? | Experience summary |
| `education` | String? | Education summary |
| `githubUrl`, `linkedinUrl`, `portfolioUrl` | String? | Professional links |
| `avatarPath` | String? | Stored avatar file |
| `resumePath` | String? | Stored PDF resume |
| `isComplete` | Boolean | Profile completion indicator |

Career path is optional and must not be required during registration.

## Profile files

Avatar and resume metadata belongs to the owning Talent.

| File | Constraint | Purpose |
|---|---|---|
| Avatar | JPG/PNG, max 2 MB | Profile picture |
| Resume | PDF, max 5 MB | Talent resume |

Store files outside the web root. Database rows may contain storage metadata and ownership, not raw file content.

## Interview preparation

### Interview topic

| Field | Purpose |
|---|---|
| `role` | DevOps, Backend, Frontend, or Full-Stack |
| `title` | Topic title |
| `description` | Topic summary |
| `isActive` | Availability |

### Topic progress

Tracks one Talent's progress for a topic:

- Topic ID
- Percentage complete
- Completed/understood state
- Last practice time

### Interview session

| Field | Purpose |
|---|---|
| `id` | UUID |
| `talentId` | Owning Talent |
| `role` | Selected role |
| `topicId` | Optional selected topic |
| `difficulty` | Beginner, Intermediate, or Advanced |
| `status` | Active or Completed |
| `startedAt` | Session start |
| `completedAt` | Session completion |

### Interview answer

Stores one answer in a session:

- Session ID
- Question ID
- Answer text
- Submission timestamp

### Interview result

Stores immutable results after completion:

- Overall score
- Correct answer count
- Incorrect answer count
- AI summary
- Strengths JSON or structured rows
- Improvement areas
- Recommended topics
- Model metadata

AI feedback is advisory and must not be presented as a hiring decision or certified assessment.

## Messaging

### Conversation

A conversation belongs to a Talent and a hiring-team or other Talent participant.

| Field | Purpose |
|---|---|
| `talentUserId` | Talent participant |
| `contactUserId` | Hiring-team or Talent participant |
| `createdAt` | Creation timestamp |
| `updatedAt` | Latest activity |

Add unique composite constraints to prevent duplicate conversation pairs where the product requires one thread per pair.

### Message

| Field | Purpose |
|---|---|
| `conversationId` | Owning conversation |
| `senderId` | Message sender |
| `body` | Text content |
| `attachmentId` | Optional attachment |
| `createdAt` | Send timestamp |

Every read and send operation must verify conversation membership.

### Read state

Unread state can be stored per participant with:

- User ID
- Conversation ID
- Last-read timestamp

## Account settings

Account settings persist:

- Email
- Theme preference: `LIGHT`, `DARK`, or `SYSTEM`
- Optional notification preferences

Email and password changes require their own verification or re-authentication flows.

## Password recovery

Store only a hashed password-reset token with:

- User ID
- Expiry
- Used timestamp
- Creation timestamp

Reset responses must not reveal whether an account exists.

## Entity relationships

```text
User 1 ─ 1 TalentProfile
User 1 ─ * Session
User 1 ─ * InterviewSession
InterviewSession 1 ─ * InterviewAnswer
InterviewSession 1 ─ 1 InterviewResult
TalentProfile * ─ * TopicProgress
Conversation 2 ─ * Message
Conversation * ─ * ParticipantReadState
User 1 ─ * ConversationParticipation
```

## Delete behavior

Deleting a Talent account must remove or anonymize:

- Talent profile
- Sessions
- Avatar and resume files
- Interview history
- Answers and AI feedback
- Sent and received private messages according to the retention policy
- Settings and preferences

Cascade rules must be explicit. Account deletion must be confirmed before destructive operations.

## Migration rules

- Rename legacy `TALENT` role and profile names to `TALENT` through a tested migration.
- Do not require `career_path` in Talent registration.
- Preserve existing user IDs and sessions during role/profile renaming.
- Generate Prisma Client after schema changes.
- Use migrations for all checked-in schema changes.
- Add indexes for session lookup, interview ownership, conversation reads, and message history.
