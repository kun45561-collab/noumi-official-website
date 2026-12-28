# Vale Returns architecture
Version 0.1 | 6 May 2027. BRD v2. See vale-returns-overview.md and vale-returns-implementation.md.
## 1. Overview
Only authorized returns representatives may invoke this read-only workflow. Keep delivery outside the assistant (R1 to R3).
## 2. System view
Desk > team authorization > lookup > Returns API
Hit > assistant > human inspection
Miss > staff
Lookup > Dublin audit store
## 3. Components
Desk R1, R3 | Identify the user and check membership. Confirm which system supplies roles.
Lookup R2 | Read the submitted ID. Refer missing records to a person.
Assistant R1 | Prepare a draft for review without sending it. Model selection pending.
Audit R3, R4 | Write ID and time to Vale's Dublin tenant.
## 4. Integration flow
Desk provides a return ID (R1) to GET /returns/{id}. The existing read-only API returns ID and status to the drafting step on a match (R2). Ask how to handle timeouts.
## 5. Data architecture
Only audit records have a specified destination, Dublin (R4). Confirm retention and storage technology. Keep no draft text (R3).
## 6. Security
Check access before lookup and inspect logs for drafts (R3).
## 7. Service requirements
Request performance, uptime, expected volumes and pilot comparison criteria. R5 gives no numerical commitment.
