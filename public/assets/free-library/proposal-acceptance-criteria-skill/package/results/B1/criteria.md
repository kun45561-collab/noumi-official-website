---
artifact: acceptance-criteria
version: "1.0"
created: 2026-12-25
status: draft
---
# IMP-4 import
## Story context
Signed-in operator, empty catalog, 10 unique valid UTF-8 CSV rows. Change only description length.
## Happy path
AC-1 IMP-4.1 | Given 4,999,999 bytes, When submitted, Then 10 rows appear.
AC-2 IMP-4.1 | Given 4,999,999 bytes, When import completes, Then the summary reads 10.
## Edge cases
No outcome specified for equality.
## Error states
AC-3 IMP-4.3 | Given 5,000,001 bytes, When submitted, Then “File too large” appears with retry.
AC-4 IMP-4.3 | Given 5,000,001 bytes, When submitted, Then the catalog remains empty.
## Non-functional criteria
AC-5 IMP-4.4 | Given any test file, When submitted, Then the audit records operator, exact bytes and result.
## Notes
Should exactly 5,000,000 bytes import or be rejected? Confirm the missing rule before assigning an expected result.
