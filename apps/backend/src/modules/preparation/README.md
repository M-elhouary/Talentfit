# Preparation module

Owns interview roles, curated topic checklists, and per-Talent reviewed-topic progress in the main application database.

The authenticated Talent API exposes `GET /api/v1/interview/topics` for the
role catalog and the current Talent's understood topic IDs, and
`PATCH /api/v1/interview/topics/:topicId/status` to update one topic's
understood state. Topic review state is stored in `interview_topic_reviews`.
