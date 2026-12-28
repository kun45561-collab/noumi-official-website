# Proposal Acceptance Criteria Skill

Fictional exercise. Use only the supplied records. No network, messages, account access or production changes.

Write independently testable acceptance criteria for feature IMP-4. Include concrete byte counts below, at and above the limit. Trace each scenario to the relevant rule. Separate open questions from assertions.

IMP-4.1 A signed-in operator imports a valid UTF-8 CSV of 10 unique product rows. Files below 5,000,000 bytes import all rows. The summary shows the imported count.
IMP-4.2 Files of exactly 5,000,000 bytes follow the success rule in IMP-4.1.
IMP-4.3 Larger files show “File too large” with a retry option and add no rows.
IMP-4.4 Each attempt creates an audit entry with operator, byte count and result. All test files contain 10 valid rows. Vary the description length only.
