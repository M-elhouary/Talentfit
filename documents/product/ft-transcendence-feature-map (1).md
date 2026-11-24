# TalentFit feature map

This document maps the Stitch Remix implementation to the current application. The [Stitch Remix Product Specification](stitch-remix-spec.md) is authoritative.

## Product features

| Area | Routes | Confirmed behavior |
|---|---|---|
| Public | `/` | Product overview and interview preview |
| Auth | `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` | Talent account and password flows |
| Dashboard | `/talent/dashboard` | Profile completion and preparation metrics |
| Profile | `/talent/profile` | Personal and professional data, avatar, resume |
| Interview | `/talent/interview` | Role selection, topics, session, results, AI feedback |
| Messages | `/talent/messages` | Conversations with hiring teams and other Talent |
| Settings | `/talent/settings` | Email, password, theme, sign-out, account deletion |

## Public home

- Hero actions navigate to sign-up and sign-in.
- Features scrolls to the feature section.
- Theme control toggles the persisted light/dark theme.
- The interview preview is a static marketing demonstration.

## Talent dashboard

The dashboard returns:

- First name and greeting
- Profile completion percentage
- Missing profile fields
- Completed session count
- Average interview score
- Overall preparation progress
- Topic progress, status, and descriptions

## Profile

The profile includes:

- Full name
- Professional title
- Location
- Biography
- Technical skills
- Experience
- Education
- GitHub, LinkedIn, and portfolio URLs
- Avatar
- PDF resume

## Interview preparation

Supported roles:

- DevOps
- Backend
- Frontend
- Full-Stack

Each role exposes tailored topics and understands/not-understood state. A session tracks:

- Selected role
- Selected topic
- Difficulty
- Current question
- Submitted answers
- Completion state
- Correct/incorrect count
- Overall score
- AI strengths
- AI improvements
- Recommended topics

## Messages

The inbox supports conversation lists, unread state, message history, text sending, attachments, and a find-talent/hiring-contact action.

The UI must be mobile-aware: show the conversation list or active thread rather than both at once.

## Settings

- Account email
- Password update
- Device sign-out
- Light, dark, and system themes
- Permanent account deletion

## Explicitly deferred

The Stitch source does not define:

- Company registration or company dashboard
- Opportunity creation
- Lab authoring
- Workspace execution
- Candidate submissions
- Company verification
- Organization administration
- Candidate review or grading UI
