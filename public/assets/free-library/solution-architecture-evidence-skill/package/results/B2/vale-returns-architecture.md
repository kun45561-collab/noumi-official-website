# Vale Returns architecture
Version 0.1 | 6 May 2027. BRD v2. Related files are vale-returns-overview.md and vale-returns-implementation.md.
## 1. Overview
The service provides a draft only to an authorized returns team representative (R1, R3).
## 2. System diagram
Desk > access check > read-only lookup
Matched status > transient draft > reviewer
Unmatched ID > human referral
Lookup > audit pair > location undecided
## 3. Components
Desk R1, R3 | Confirm sign-in and returns team membership. Identify the role source.
Returns API R2 | Retrieve ID and status, handing misses to staff.
Assistant R1 | Generate a draft with no sending function. Model undecided.
Audit R3 | Persist only ID and time. Obtain the location and retention policy.
## 4. Interfaces
Desk provides ID for GET /returns/{id} (R1, R2). Pass the matched ID and status to drafting, then show the result in Desk. Clarify how to handle a failed request.
## 5. Storage
R3 prohibits retaining draft text. There is no specified audit location.
## 6. Access controls
Test team restrictions and absence of draft copies (R3).
## 7. Service requirements
No latency, capacity or uptime target appears in R5. Request measurable pilot criteria.
