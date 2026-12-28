# Vale Returns architecture
Version 0.1 | 6 May 2027. BRD v2. See vale-returns-overview.md and vale-returns-implementation.md.
## 1. Architecture overview
Limit assistant access in Desk to signed-in returns representatives. Every draft requires human inspection. The assistant cannot send replies (R1, R3).
## 2. System view
Desk > assistant access check > lookup > Returns API
Match > AI draft > human review
No match > human referral
Lookup > ID and time > audit record
## 3. Component responsibilities
Desk R1, R3 | Collect the return ID. Confirm which system provides team membership before allowing a lookup.
Lookup R2 | Use the existing read-only service. Refer misses to staff.
Assistant R1, R3 | Draft from a confirmed match without retaining text. Model choice remains open.
Audit R3 | Store lookup ID and time. Confirm where records may reside and how long to keep them.
## 4. Integration
Submit the ID from Desk to GET /returns/{id}. The API returns ID and status only (R1, R2). Show the resulting draft in Desk. Ask how to handle timeouts.
## 5. Data
Keep draft content out of persistent storage. The audit platform and region are unspecified (R3).
## 6. Security
Test denial outside the returns team and check logs for draft text (R3).
## 7. Service requirements
R5 calls for a pilot comparison. Obtain measures and expected volumes before proposing any response or availability targets.
