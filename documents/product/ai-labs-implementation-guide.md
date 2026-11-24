# Interview preparation implementation guide

The Stitch Remix supersedes the earlier company-lab implementation guide.

Use the [Stitch Remix Product Specification](stitch-remix-spec.md) for routes, UI states, API endpoints, and product scope.

## Interview session flow

1. Talent selects a role and topic.
2. The backend creates an interview session.
3. The backend supplies the current question.
4. The Talent submits an answer.
5. The backend stores the answer and returns a saved/next-question response.
6. The Talent completes or exits the session.
7. The backend stores the result and generates AI feedback.
8. The Talent dashboard and interview page read the resulting score and progress.

## Required UI states

- Setup
- Loading
- Active question
- Answer submitted
- Session results
- Empty topic list
- No previous sessions
- API error with retry
- Completed-topic state

## AI feedback contract

AI feedback should include:

- Overall score
- Correct answer count
- Incorrect answer count
- A concise result summary
- Strengths
- Areas for improvement
- Recommended topics

AI output must not be stored as a single unauditable string. Preserve model metadata, session ID, and structured result fields where practical.

## Prompt boundaries

- The backend authorizes session access.
- Prompts include only the selected role, topic, difficulty, question, and submitted answer.
- System instructions prevent the model from claiming that it verified the Talent's code or hiring suitability.
- Feedback is advisory and limited to the provided interview evidence.
- Provider failures leave the session answer saved and expose a retryable state.

## Dashboard integration

The dashboard consumes one shared preparation response containing:

- Welcome name
- Profile completion
- Missing profile fields
- Completed session count
- Average score
- Overall preparation progress
- Topic progress

## Deferred

Do not implement lab authoring, workspace terminals, candidate submissions, company review, or opportunity management unless a later approved specification restores those features.
