# Vale Returns architecture
Version 0.1 | 6 May 2027. BRD v2. See vale-returns-overview.md and vale-returns-implementation.md.
## 1. Architecture overview
Keep lookup, drafting and audit separate. Only the returns team may request a draft. A person reviews every result. The assistant has no send function (R1, R3).
## 2. System flow
Signed-in staff > Desk > team check > lookup > Returns API
Match > AI draft > Desk review
No match > human referral
Lookup > ID and time > Dublin audit records
## 3. Components
Desk  R1, R3 | Accept a return ID from a signed-in representative. Check returns membership before lookup. Confirm how Desk exposes team membership.
Lookup  R2 | Retrieve one return. Do not write to the source. Send misses to staff without generating a status.
Assistant  R1, R3 | Compose a transient draft from a confirmed result. Model choice and processing location are open.
Audit  R3, R4 | Record the lookup ID and time only. The Dublin requirement applies to audit storage.
## 4. Interfaces and data flow
Desk supplies the ID to GET /returns/{id}. The existing read-only API returns ID and status (R1, R2). A match feeds the draft view. Missing IDs take the human path. Confirm timeout behavior.
## 5. Data architecture
Return data remains with the Returns API (R2). Persist the audit pair in Vale's Dublin tenant (R3, R4). Resolve record lifetime and storage technology before implementation.
## 6. Access controls
Reject non-team requests before lookup. Test that draft content never enters logs or history (R3). Confirm the identity source.
## 7. Service requirements
R5 requires comparison to manual lookup. Ask the service lead for volumes, response time, availability and evaluation criteria. None is a committed target.
