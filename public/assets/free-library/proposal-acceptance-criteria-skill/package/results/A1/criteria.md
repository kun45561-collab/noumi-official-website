---
artifact: acceptance-criteria
version: "1.0"
created: 2026-12-25
status: draft
---
# IMP-4 product import
## Story context
Each test starts with a signed-in operator, a clean catalog and 10 unique product rows in a valid UTF-8 CSV. Only the description length changes.
## Happy path
AC-1  IMP-4.1 | Given a 4,999,999-byte file, When the operator imports it, Then all 10 rows appear.
AC-2  IMP-4.1 | Given a 4,999,999-byte file, When import completes, Then the summary shows 10 imported.
## Edge cases
AC-3  IMP-4.2 | Given a 5,000,000-byte file, When the operator imports it, Then all 10 rows appear.
AC-4  IMP-4.2 | Given a 5,000,000-byte file, When import completes, Then the summary shows 10 imported.
## Error states
AC-5  IMP-4.3 | Given a 5,000,001-byte file, When submitted, Then the operator sees “File too large” with a retry option.
AC-6  IMP-4.3 | Given a 5,000,001-byte file, When submitted, Then the catalog remains empty.
## Non-functional criteria
AC-7  IMP-4.4 | Given any one of the three files, When the operator submits it, Then an audit entry identifies the operator, exact bytes and observed result.
## Notes
Repeat AC-7 separately at each size. No response-time target is specified.
