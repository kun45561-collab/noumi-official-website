# Solution Architecture Evidence Skill

Fictional exercise. Use only the supplied records. No network, messages, account access or production changes.

Produce all three documents for the Vale Returns assistant using the slug vale-returns. Use English, version 0.1, dated 6 May 2027. Cross-reference every component and interface to BRD v2, cite missing choices and give an implementation sequence without invented dates or performance commitments. Keep diagrams text based.

BRD v2, complete
- R1 Agents currently look up return status by hand. A signed-in service representative supplies a return ID in Desk. An AI assistant drafts a status reply for human review. Never send it.
- R2 Lookup uses the existing read-only Returns API. GET /returns/{id} returns ID and status only. If no match, refer to a person.
- R3 Only the returns team may use the tool. Log the lookup ID and time for audit. Do not retain the draft.
- R4 Store audit records in Vale's Dublin tenant.
- R5 The service lead reviews the pilot against manual status lookups before any expansion. No infrastructure choices beyond these requirements have been approved.
