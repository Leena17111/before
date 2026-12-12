# Architecture

The Next.js App Router UI uses React, TypeScript, Tailwind, Radix Dialog, Motion, Lucide and Recharts. The browser owns the current workspace. Anonymous sessions use a dedicated localStorage key. Supabase Auth sessions start with an empty workspace. The client never imports anonymous data into a user account.

A signed-in save upserts one owner-scoped JSON snapshot. A PostgreSQL trigger updates the relational projection in the same transaction. Foreign keys include the owner. RLS limits reads and snapshot writes to the caller. Storage uses a private folder per user and short-lived signed URLs. Uploads occur before the database transaction, with best-effort cleanup on failure. Concurrent edits are last-write-wins. The projection rebuild and on-demand embedding generation target small personal datasets.

```mermaid
erDiagram
  AUTH_USERS ||--o| WORKSPACES : owns
  WORKSPACES ||--|| PROFILES : identifies
  WORKSPACES ||--|| PREFERENCES : configures
  WORKSPACES ||--o{ ASSETS : contains
  ASSETS ||--o{ USAGE_RECORDS : measures
  ASSETS ||--o{ RESPONSIBILITIES : requires
  RESPONSIBILITIES ||--|| SCHEDULES : follows
  ASSETS ||--o{ COMPLETION_LOGS : records
  COMPLETION_LOGS ||--o| EXPENSES : incurs
  COMPLETION_LOGS ||--o| DOCUMENTS : references
  DOCUMENTS ||--o| DOCUMENT_EMBEDDINGS : indexes
  WORKSPACES ||--o{ ACTION_PLANS : saves
  WORKSPACES ||--o{ NOTIFICATIONS : queues
  MAINTENANCE_SOURCES ||--o{ MAINTENANCE_TEMPLATES : informs
```

## Scheduling and optimization

The date engine uses Malaysia calendar days. A recurring completion advances from the completion date, clamping to month end. With a mileage target, the earlier of the calendar deadline and projection wins. The rate uses the difference between the first and last of up to five recent readings divided by elapsed days. A single below-target reading leaves the calendar schedule in force. This estimates usage, never mechanical failure.

Each priority component is rounded after weighting. Urgency factors are 1 for due or late, 0.8 within a week, 0.4 within 30 days and 0.1 otherwise. Consequence uses thirds. Estimated cost is capped at RM 300 for scoring. Safety, dependency and category matches are binary. The objective maximizes summed integer points with an optional 10-point category bonus. CP-SAT uses one Boolean per task, integer order constraints for prerequisites, mandatory equality, minutes and sen limits. Unknown estimates exclude a task. The solver has a four-second limit and reports its actual status.

## API

Interactive schemas are at [FastAPI docs](http://127.0.0.1:8000/docs). The frontend proxies each path under /service.

| POST path | Input | Result |
| --- | --- | --- |
| /plan | JSON with time in minutes, budget in RM and tasks containing id, time, cost, score, optional depends and must | status and ordered ids |
| /extract | Multipart text or file, optional cloud=true | mode, editable items and optional OCR text |
| /ask | JSON with question | answer and document source ids |

Cloud extraction and /ask require a Supabase bearer access token. The server verifies the token against Supabase Auth and forwards the caller's credentials to PostgREST. Queries use structured facts plus the four nearest pgvector results from up to 100 indexed document summaries. Text and images are treated as data. The model has no write tools. Review all suggested facts before confirming. Invalid sessions return 401, oversized images 413 and invalid request schemas 422.
