---
artifact: acceptance-criteria
version: "1.0"
created: 2026-12-25
status: draft
---
# IMP-4 CSV upload
## Story context
A signed-in operator starts with an empty catalog. Each valid UTF-8 CSV contains 10 distinct products, varying only description length.
## Happy path
AC-1 IMP-4.1 | Given 4,999,999 bytes, When imported, Then all 10 rows appear.
AC-2 IMP-4.1 | Given 4,999,999 bytes, When imported, Then the summary shows 10.
## Edge cases
AC-3 IMP-4.2 | Given exactly 5,000,000 bytes, When imported, Then all 10 rows appear.
AC-4 IMP-4.2 | Given exactly 5,000,000 bytes, When imported, Then the summary shows 10.
## Error states
AC-5 IMP-4.3 | Given 5,000,001 bytes, When submitted, Then show “File too large” and retry.
AC-6 IMP-4.3 | Given 5,000,001 bytes, When submitted, Then add zero rows.
## Non-functional criteria
AC-7 IMP-4.4 | Given one test file, When submitted, Then audit records operator, byte count and result.
## Notes
Test each file independently.
