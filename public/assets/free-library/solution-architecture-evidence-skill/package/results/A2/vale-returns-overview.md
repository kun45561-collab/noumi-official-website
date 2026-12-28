# Vale Returns overview
Version 0.1 | 6 May 2027. BRD v2. See vale-returns-architecture.md and vale-returns-implementation.md.
## 1. Executive summary
Introduce an assistant for a limited returns pilot. The service lead must review the comparison with manual work before expanding (R5).
## 2. Business context
Signed-in representatives currently retrieve statuses by hand in their workflow. Limit the assistant to the returns team (R1, R3).
## 3. Solution
Desk accepts one ID and presents an unsent draft for human review when the API finds a record. Hand misses to staff (R1, R2). Keep ID and time in the Dublin tenant, never draft text (R3, R4). Model choice remains open.
