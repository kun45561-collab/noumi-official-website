# Vale Returns overview
Version 0.1 | 6 May 2027. BRD v2. See vale-returns-architecture.md and vale-returns-implementation.md.
## 1. Executive summary
Pilot a human-reviewed status assistant in Desk. The service lead must compare it with manual lookups before expansion (R1, R5).
## 2. Business context
Representatives check return status by hand. Only signed-in returns staff may use the proposed assistant (R1, R3). They need a draft they can inspect. The tool cannot send it or keep a copy.
## 3. Solution overview
Look up one return in the read-only service and show a draft if the ID matches. Refer unmatched requests to a person (R2). Keep the lookup ID and time in Vale's Dublin tenant (R3, R4). Storage technology, model and rollout dates remain undecided.
