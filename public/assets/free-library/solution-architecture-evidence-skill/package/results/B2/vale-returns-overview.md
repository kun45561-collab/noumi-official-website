# Vale Returns overview
Version 0.1 | 6 May 2027. BRD v2. See vale-returns-architecture.md and vale-returns-implementation.md.
## 1. Executive summary
Limit the assistant to a pilot. Confirm audit storage location before setup.
## 2. Business context
The returns team currently checks status manually. A signed-in representative needs a reviewable reply in Desk, with no automatic sending (R1, R3).
## 3. Approach
Use the existing read-only API and refer unmatched requests to staff (R2). Log time and lookup ID, retaining no drafts (R3). The service lead reviews results against manual checks before any wider use (R5).
