# LangHub CRM — Requirements Clarification Document

**Status:** Draft for stakeholder validation
**Prepared for:** Marcus Reid, Project Manager
**Scope of this document:** Consolidates and cross-checks all materials in `02 Research and Analysis` (executive brief, project handover, and seven stakeholder interviews) to establish what is confirmed, what is ambiguous or conflicting, what is missing, and what must be decided before Phase 1 Design (per the Indicative Timeline, Jun–Jul 2026).

---

## 1. Purpose, Source Inventory, and Document Status

### 1.1 Purpose

This document is a decision instrument, not a specification. It exists to surface — before BRD/FRD drafting begins — where the source material agrees, where it disagrees, and where it is silent, so that open items can be assigned an owner and closed with evidence rather than assumption.

### 1.2 Source Inventory

| # | Source | Type / Author | Date | Authority | Notes |
|---|--------|---------------|------|-----------|-------|
| S1 | `executive-business-brief.pdf` | Executive Business Requirements Brief — Ethan Lin (CEO), V1.2 | 2026-03-15 | Highest — sets business objectives, success metrics, scope boundary, prioritization principles | Explicitly "problem descriptions, not feature requirements" |
| S2 | `crm-project-handover.docx` | Project Handover Document — Daniel Brooks (Product Director), V1.0 | 2026-04-01 | High — operationalizes S1 into candidate functional requirements | References S1 directly; internally consistent with it |
| S3 | `interview-alex-martinez-sales-rep.md` | Stakeholder interview — Sales Rep | 2026-04-07 | Stakeholder evidence | Raw notes, **not reviewed by interviewee** |
| S4 | `interview-rachel-kim-presales-engineer.md` | Stakeholder interview — Pre-Sales Solution Engineer | 2026-04-10 | Stakeholder evidence | Raw notes, **not reviewed by interviewee** |
| S5 | `interview-jennifer-walsh-marketing-manager.md` | Stakeholder interview — Marketing Operations Manager | 2026-04-14 | Stakeholder evidence | Raw notes, **not reviewed by interviewee** |
| S6 | `interview-james-lee-ecosystem-manager.md` | Stakeholder interview — Ecosystem Partnerships Manager | 2026-04-17 | Stakeholder evidence | Raw notes, **not reviewed by interviewee** |
| S7 | `interview-david-park-sales-director.md` | Stakeholder interview — Sales Director | 2026-04-22 | Stakeholder evidence | Raw notes, **not reviewed by interviewee** |
| S8 | `interview-laura-bennett-legal-counsel.md` | Stakeholder interview — Legal Counsel | 2026-04-24 | Stakeholder evidence; **decision owner** for approval-workflow policy | Raw notes, **not reviewed by interviewee** |
| S9 | `interview-kevin-zhao-it-system-administrator.md` | Stakeholder interview — IT/Systems Administrator | 2026-04-27 | Stakeholder evidence; **decision-implementer**, explicitly declines to set policy | Raw notes, **not reviewed by interviewee**; conducted later than the others and covers gaps the others left open |
| S10 | `Current Business Process/CRM-Business-Process-Diagram.png` | Supplementary visual — current-state process sketch | undated | Supporting/illustrative | Used only to corroborate interview descriptions of today's process, not treated as an independent requirements source |

**Reviewed and excluded as out-of-scope for this project's evidence base:**

| Excluded item | Reason |
|---|---|
| `History cases/Customer_Requirements_AI_Parsing_Project_Blueprint_V1.2_20260424.md` | Blueprint for an unrelated customer (Malu Riyong Youjie Automotive Electrical Co.) and an unrelated system (AI document-parsing workflow). No LangHub CRM content. |
| `History cases/Template_Noumi_CRM_Project_Blueprint.docx` | Generic blank blueprint template (structure/formatting only, no project-specific content). May be useful later as a **document template**, not as requirements evidence. |

**Caveat applied throughout this document:** S3–S9 are explicitly marked "raw notes — not reviewed by interviewee." Direct quotes are treated as the stakeholder's stated position (Confirmed statement of fact/preference), but figures and edge-case details within them have not been through interviewee sign-off. Where a number or claim from an interview is load-bearing for a decision, this is flagged rather than silently upgraded to fully validated fact.

### 1.3 Document Status

Draft for stakeholder validation. Contains visible `TBD` and `Open` markers by design — these are not omissions to be filled in before circulation, they are the point of the document.

---

## 2. What Is Clearly Understood

Organized by topic, each point traceable to source.

### 2.1 Background and business drivers

- LangHub is an enterprise AI capability platform; signed accounts have grown from 60 to 220+, sales headcount from 8 to 20, and Marketing, Ecosystem Partnerships, and Pre-Sales have each become standalone teams. [S1 §1; S2 §1]
- Today, each function runs on disconnected personal tools (rep spreadsheets, chat handoffs, personal Excel files, phone calendars/notes apps) with no shared system of record. [S1 §1; S2 §1, §7; corroborated in every interview S3–S9]
- The trigger cited by leadership: a key enterprise prospect told LangHub that two reps had contacted them simultaneously and said "your internal coordination seems broken." [S1 §1] — independently corroborated by the Sales Director (four to five such incidents per quarter, discovered by clients, not by the system) [S7] and the Sales Rep (a similar incident he personally experienced) [S3].
- Full intended lifecycle scope: **Marketing → Ecosystem → Sales → Pre-Sales → Contract.** [S1 §4; S2 §1]
- Four core business problems, consistently stated in both leadership documents: (1) information silos / memory-based collaboration, (2) no real-time, trustworthy sales data for leadership, (3) unmeasurable marketing/ecosystem ROI, (4) cross-team workflows dependent on manual, chat-based handoffs. [S1 §2; S2 §3]

### 2.2 Success measures and scope boundary (leadership-confirmed)

| Metric | Current state | 12-month target |
|---|---|---|
| Sales data availability | Monthly rollup takes 3–5 days | Real-time, no manual reporting |
| Duplicate account follow-up incidents | 4–5 per quarter | 0 |
| Marketing lead conversion visibility | No tracking capability | Full funnel view by channel/campaign |
| Pre-sales scheduling conflicts | 2–3 per month | 0 (system-enforced) |
| Weekly sales meeting duration | 1.5–2 hours | ≤45 minutes |
| Account handoff quality (subjective) | 3/10 | 7/10 |

[S1 §3]

- **In scope:** internal platform spanning Sales, Marketing, Ecosystem, and Pre-Sales across the full deal lifecycle; account profiles, lead management, opportunity tracking, contract workflow; real-time leadership dashboards. **Optional (assess feasibility, not a hard commitment):** enterprise messaging notification integration. **Out of scope (Phase 2 or never):** external customer-facing portal, Finance system integration, large-scale marketing automation. [S1 §4]
- Website-form-to-CRM auto-sync is explicitly called a **hard requirement**, distinct from the optional messaging integration. [S1 §4]
- Prioritization principles set by leadership: solve information silos before efficiency; ship the leadership dashboard before granular features; prefer "focused and used" over feature breadth. [S1 §5]
- Indicative timeline: Discovery Apr–May 2026 → Phase 1 Design Jun–Jul 2026 → Phase 1 Development Aug–Oct 2026 → Phase 1 Launch Q4 2026 → Phase 2 Planning 2027 H1. [S2 §6]

### 2.3 Lead Management

- 8 lead source tags: website, self-hosted event, third-party event, list import, internal referral, partner, outbound, customer referral. [S2 §4.1]
- Single-entry manual input and bulk Excel import (up to 1,000 rows). [S2 §4.1]
- Manual and rule-based auto-assignment by region/industry. [S2 §4.1]
- Disposition: mark invalid (reason required) or convert to account. [S2 §4.1]
- Marketing's three actual lead channels today (website forms, self-hosted events, third-party trade shows) map to 3 of the 8 tags; the weekly CSV-export-and-chat handoff takes Marketing ≥30 minutes per batch and gives Marketing zero downstream visibility. [S5]
- Website form submissions are technically straightforward to push into the CRM in real time via the existing WordPress/Gravity Forms webhook — IT estimates a few days of engineering work once the CRM API is defined. This is **not** a technical risk to the timeline. [S9]
- Partner-sourced leads arrive today as an unstructured chat message from the partner to the Ecosystem Partnerships Manager, who manually forwards them to a sales rep with no system record. [S6]
- Sales reps today receive leads from at least four different unreconciled channels (marketing batch exports, manager DMs, personal event contacts, client referrals), landing in personal spreadsheets with no way to tell who else may be working the same company. [S3]

### 2.4 Account Management

- Account profile: company name, industry, headcount, website, primary contacts, assigned rep. [S2 §4.2]
- Five-stage status: Prospect → Active → Opportunity → Customer / Inactive. [S2 §4.2]
- Follow-up log: date, channel (call/email/visit), summary, next follow-up date. [S2 §4.2]
- Duplicate detection: alert on company-name match. [S2 §4.2]
- Stale follow-up alert: triggers at 14+ days of no activity. [S2 §4.2]
- Sales reps want account handoffs to carry full history so an incoming rep doesn't lose institutional context (a real incident: a rep lost a client relationship because a departing colleague's handoff was informal and incomplete). [S3]

### 2.5 Opportunity Management

- Opportunity auto-created when an account reaches "Opportunity" status. [S2 §4.3]
- Fields: description, estimated contract value, competitive landscape, expected close date, current stage. [S2 §4.3]
- Five-stage pipeline: Initial Contact → Needs Confirmed → Proposal Sent → Contract Negotiation → Won/Lost. [S2 §4.3]
- Win/loss requires a reason; lost deals must capture competitor information. [S2 §4.3]
- The Sales Director's core need is a real-time funnel by team/rep/product line, independent of self-reported numbers, plus stalled-opportunity alerting — directly motivated by a lost major account that went three weeks without follow-up, undetected. [S7]

### 2.6 Pre-Sales Management

- Notify pre-sales on opportunity creation (in-app + optional messaging integration). [S2 §4.4]
- Pre-sales can view account profile and follow-up history, read-only. [S2 §4.4]
- Sales creates a "pre-sales visit request" with date/time, location, objective, participants. [S2 §4.4]
- Pre-sales calendar view with conflict detection and visual highlighting. [S2 §4.4]
- Post-visit feedback form: conclusions, risks, recommended next steps. [S2 §4.4]
- The Pre-Sales Engineer's top three stated needs — advance visibility into her own schedule for reps booking her, client context before a visit without having to ask the rep, and a structured place to log visit outcomes visible to sales and management — map directly onto the above FRs. She has been double-booked twice and once had a visit cancelled on one hour's notice. [S4]
- She explicitly does not want a heavy form: "Keep the fields minimal and meaningful." [S4]

### 2.7 Ecosystem Partner Management

- Partner profile: company, contact, tier (Bronze/Silver/Gold), agreement start/end dates. [S2 §4.5]
- Partner-sourced leads must link to a specific partner record. [S2 §4.5]
- Per-partner exportable conversion report (leads → qualified → opportunities → closed). [S2 §4.5]
- The Ecosystem Partnerships Manager manages ~40 active partners and ~20–30 partner-sourced leads/month, currently tracked only in a personal Excel file only he can access; QBR prep currently takes about half a day of manual reconciliation, and he has been unable to answer a partner's direct question about their referral-to-close rate on the spot. [S6]
- Partner-sourced vs. direct-sourced leads currently have no system distinction, which has already caused a commission-attribution conflict when a partner referred a company a rep was already independently pursuing. [S6]

### 2.8 Contract Management

- Baseline from the handover: create a contract record linked to a won opportunity; approval workflow of "minimum two levels (Sales Director → Legal)"; auto-update account status to "Customer" on contract completion. [S2 §4.6]
- Legal Counsel — the actual decision owner for this workflow — provided substantially more detail than the handover's baseline (see §3.3 for how this refines rather than contradicts the baseline):
  - Standard-case flow: Sales Director, then Legal — two stages, matching the handover. [S8]
  - An automatic **third stage (Finance)**, triggered by rule rather than manual judgment, when contract value exceeds a threshold **or** the contract contains any non-standard term (custom liability clause, non-template payment terms, discount beyond the approved band). The exact value number is not yet set (§6, OQ-004). [S8]
  - Backup reviewers are required for both the Legal stage and the Sales Director stage — today there is no backup for either. [S8]
  - E-signature integration that writes the fully executed document back into the CRM record — the specific e-signature vendor is not yet chosen. [S8]
  - Signed contracts must be retained for at least 7 years, with access restricted to Legal, Finance, and the Sales Director on that account only — not the whole sales team. [S8]
  - Legal commits to a 3-business-day SLA on her stage when Finance is not triggered; she could not speak to a Finance SLA. [S8]
  - Legal is willing to accept a simplified, Sales-Director-only approval for Phase 1 (answering Open Question OQ-004 from S1/S2), but only under a jointly agreed value ceiling and only for contracts using the standard template with no custom terms — with no exceptions, even temporarily, above that ceiling or with non-standard language. [S8]

### 2.9 Dashboard and Reporting

- Homepage real-time sales funnel (counts by stage, monthly additions, period-over-period change); notification center (lead-loss alerts, stalled-follow-up reminders, opportunity-at-risk warnings); admin filters by rep/team/period/product line. [S2 §4.7]
- This directly answers the Sales Director's stated top need and leadership's stated build-priority ("ship the dashboard before granular features"). [S1 §5; S7]

### 2.10 Technical constraints and delivery context (IT)

- No company-wide identity provider exists today (Google Workspace email only, no SSO/SAML); standing one up is a separate, larger initiative than this CRM. [S9]
- Slack is the confirmed company-standard internal chat tool (not Teams) — the one to build any messaging-notification integration against, if that optional scope item proceeds. [S9]
- IT can implement record-level (self vs. team) and field-level permission rules once given the business rule; it does not consider this an IT decision to make unilaterally. [S9]
- Website-form and Slack integrations are both rated low-risk/low-effort by IT; the open question was never feasibility, it was that IT had not previously been consulted. [S9]
- IT cannot scope historical-data migration without actual file samples from a representative set of reps, plus the Ecosystem Manager's partner Excel and Marketing's lead export — none of which have been provided yet. [S9]
- No data-residency mandate exists today, but IT wants Legal's confirmation before a hosting region is locked; IT defaults to cloud-first absent a reason otherwise. [S9]
- No company-wide retention policy exists for business records/audit logs; IT wants this aligned with Legal's 7-year contract-retention rule rather than set independently. [S9]

---

## 3. Ambiguities and Conflicting Statements

| # | Issue | Conflicting/ambiguous inputs | Why it matters |
|---|---|---|---|
| C-1 | **Stale-opportunity alert threshold.** Handover specifies a fixed 14-day no-activity trigger. But the Sales Director's own motivating anecdote — losing a major account after three weeks of undetected inactivity — was framed around wishing he'd been alerted "at the one-week mark." | S2 §4.2 ("14+ days") vs. S7 (implies ~7 days would have been more useful) | A fixed 14-day threshold may be too slow for the exact failure mode leadership cites as the project's trigger event. Needs an explicit decision, not silent reconciliation. |
| C-2 | **Pre-sales conflict-detection timing.** Both leadership documents flag this as explicitly unresolved (does the system block at the sales rep's submission, or does the pre-sales engineer discover the conflict after being notified?). The Pre-Sales Engineer's account of two double-bookings — both caused by no one checking with her before committing her time — is a strong signal toward "block at submission," but this has not been decided by anyone with the authority to decide it. | S1 §6 Q3; S2 §5 Q3; S4 | UX and system-logic impact is significant (per S1/S2's own framing); leaving it open risks building the wrong interaction pattern. |
| C-3 | **Contract approval workflow granularity.** The handover's phrase "minimum two levels (Sales Director → Legal)" is a simplified baseline. Legal's actual design has a conditional third stage, backup-approver requirements, and Phase-1-only conditions that the handover's language does not capture. This is not a contradiction — Legal is the decision owner and her input should supersede the shorthand — but the FRD must not draft from the handover's simplified line without incorporating Legal's fuller model. | S2 §4.6 vs. S8 | Risk of building only the two-stage happy path and missing the mandatory conditional-escalation logic, backup-approver handling, and Phase-1 guardrails Legal explicitly requires. |
| C-4 | **Personal quota visibility for reps.** The handover's dashboard requirement (§4.7) is framed entirely around admin/leadership filtering by rep, team, period, product line. It does not explicitly state a rep-facing self-service view. The Sales Rep explicitly asked to "see my own quota progress without having to ask." | S2 §4.7 vs. S3 | Unclear whether this is already covered by "admin filter... by rep" (i.e., a rep could use the same view) or is a distinct, currently un-scoped requirement. |
| C-5 | **Bulk import row cap vs. actual data volume.** The handover specifies bulk Excel import up to 1,000 rows. No source has yet confirmed this is consistent with the reps' actual spreadsheet sizes, the partner Excel, or Marketing's lead exports — IT explicitly states it cannot assess volume without seeing the files. | S2 §4.1 vs. S9 | The 1,000-row figure may be arbitrary rather than derived from real data; could be too low (migration) or irrelevant (if migration doesn't use this path at all). |
| C-6 | **Trigger for Account status moving to "Opportunity."** The handover states an opportunity auto-creates "when an account status reaches Opportunity," but no source specifies who or what changes the account's status to "Opportunity" in the first place — manual rep action, a rule, or something else. | S2 §4.2–4.3 | Without this, the lead-to-opportunity handoff — the exact transition point where Pre-Sales gets notified — is not fully specified. |

---

## 4. Missing Information by Topic

**Objectives and measures** — Leadership's 6-metric table (§2.2) is solid, but no metric exists yet for contract-approval cycle time, partner-lead conversion improvement, or marketing lead-quality feedback — three areas stakeholders raised directly (S6, S8, S5) without a corresponding success measure being defined.

**Scope** — Whether "sales tagging/rating leads for marketing feedback" (S5) and "rep self-service quota view" (S3, see C-4) are Phase 1 in-scope items or deferred has not been decided; neither appears in the handover's FR list, but both were explicitly requested by name.

**Stakeholders and roles** — Finance is a named participant in the contract-approval workflow (conditional escalation, and per Legal, restricted access to signed contracts) but is **not listed** in the handover's stakeholder table, and no Finance interview exists in the source material. This is a material gap: Finance's escalation-threshold input, SLA, and system needs are currently represented only secondhand, through Legal.

**Process and states** — The manual/rule trigger for Account → "Opportunity" transition (C-6); whether an Account can move back out of "Inactive" and by whom; what happens when auto-assignment rules (region/industry) cannot determine an owner for a new lead, including partner-referred leads that may not carry clean region/industry data today (per S6's description of the current informal handoff).

**Data and validation** — Which Account/Opportunity/Contact fields are mandatory vs. optional has not been itemized; the exact duplicate-detection matching logic beyond "company name match" (exact string? fuzzy/normalized matching? case handling?) is unspecified — significant given IT's warning that real spreadsheet data is likely to have inconsistent naming (S9).

**Business rules and policy** — The Finance-escalation value threshold (OQ-004); the Phase-1 Sales-Director-only approval ceiling (OQ-004); the named backup approvers for Legal and Sales Director stages (OQ-009); the final stale-follow-up threshold (C-1/OQ-011); field-level restrictions beyond signed-contract access (OQ-008).

**Permissions** — Record-level visibility model, self-only vs. team-visible (OQ-002); login/authentication approach given no SSO exists (OQ-015).

**Integrations** — Website-webhook API contract detail, dependent on CRM API definition (OQ-001 residual); firm commitment (or non-commitment) to Slack notification integration for Phase 1 (OQ-016); e-signature vendor selection, currently unnamed by Legal ("whatever e-signature tool we use").

**Reporting** — Exact format/frequency of the per-partner conversion report beyond "exportable" (S2 §4.5); whether the leadership dashboard's metric set is meant to be a superset or exact match of the Exec Brief's 6-metric success table.

**NFR and compliance** — No source has addressed performance, uptime/availability, backup/disaster recovery, or security controls beyond permissions and contract-document access. Data residency (OQ-006) and record/audit-log retention policy (OQ-007) are explicitly flagged as pending by IT and require Legal's input.

**Migration and transition** — No decision on whether historical spreadsheet data will be migrated at all; IT needs actual file samples (reps' spreadsheets, partner Excel, marketing export) before it can even estimate the effort (OQ-005); no adoption-risk mitigation plan exists for the scenario where reps must run two systems in parallel post-launch (RISK-003, explicitly named as unresolved in both S1 §4 and S2 §5).

---

## 5. Assumption Register

| Assumption ID | Statement | Basis | Impact if wrong | Validation owner | Validation method/date | Status | Affected IDs |
|---|---|---|---|---|---|---|---|
| AS-001 | For planning purposes only, Phase 1 design work may provisionally sketch a "self-only" default visibility model, pending an explicit decision. | No data-visibility rule has been set; a placeholder is needed to keep design moving. | Rework of permission logic and any dependent UI if the actual decision is "team-visible." | Sales Director (David Park) | Explicit decision requested; needed by Phase 1 Design (Jun 2026) | Open — not yet validated | OQ-002 |
| AS-002 | For planning purposes only, pre-sales conflict detection is provisionally assumed to occur at visit-request submission time (blocking the sales rep), not after pre-sales notification. | Directionally supported by Rachel Kim's stated preference and double-booking incidents (S4), but not a formal decision. | UX rework if the decided model is "discover after notification"; continued double-booking risk if left unresolved. | Product/PM with Sales Director + Pre-Sales input | Explicit decision requested; needed by Phase 1 Design | Open — not yet validated | OQ-003 |
| AS-003 | The 14-day stale-follow-up threshold from the handover is assumed current pending confirmation, despite the Sales Director's anecdote suggesting an earlier trigger might better serve the stated goal. | S2 §4.2 is the only explicit numeric source. | Alerts may fire too late to prevent the exact failure mode motivating this feature. | Sales Director (David Park) | Explicit decision requested; needed by Phase 1 Design | Open — not yet validated | OQ-011, C-1 |
| AS-004 | "Automatic website form sync" is assumed to apply only to website contact-form leads specifically (per the confirmed WordPress/Gravity Forms webhook), not to self-hosted or third-party event leads, which may still require manual entry or bulk import. | S9 describes the webhook mechanism only for the website form channel. | Event-lead intake process may be left undesigned if this assumption is wrong. | Marketing Ops Manager (Jennifer Walsh) + IT | Confirm during Phase 1 Design | Open — not yet validated | RULE-001 |
| AS-005 | Historical spreadsheet data migration is assumed **not guaranteed** for Phase 1 launch, since IT has not yet received the file samples it needs to scope the work. | S9 — no samples provided as of the interview date. | If migration is actually planned and this assumption is wrong, dual-system adoption risk (RISK-003) is understated in planning. | Project Manager (Marcus Reid) + IT | Obtain file samples and a go/no-go decision before Phase 1 Design | Open — not yet validated | OQ-005, RISK-003 |

---

## 6. Prioritized Open-Question Register

| OQ ID | Question/decision | Why it matters | Current knowledge | Working assumption | Impact if wrong | Decision owner | Needed by | Affected IDs | Priority | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| OQ-002 | Should record-level data visibility default to self-only or team-visible? | Shapes collaboration norms, duplicate-detection UX, and permission build. | No decision; IT ready to implement once told (S9). | AS-001 | Rework of permission model and dependent screens. | Sales Director | Phase 1 Design (Jun 2026) | Account/Opportunity permissions | Blocking | Open |
| OQ-004 | What is the exact contract value threshold (and Phase-1 Sales-Director-only approval ceiling) that triggers mandatory Finance escalation / requires Legal even in Phase 1? | Gates whether contracts bypass necessary review or over-escalate routine deals; Legal will not compromise on this without a number. | Structure confirmed by Legal (value threshold OR non-standard terms); no number set (S8). | None proposed | Contracts could skip required review, or Phase 1 could ship without any usable approval gate. | Legal + Finance + Sales Director, jointly | Before Phase 1 contract-module design | Contract approval workflow | Blocking | Partially answered — structure set, number TBD |
| OQ-005 | Will historical spreadsheet/partner/marketing data be migrated, and what is the plan to prevent dual-system use if not? | Central adoption risk named by leadership itself. | IT cannot scope without real file samples; none provided (S9). | AS-005 | Reps forced into parallel systems post-launch, undermining adoption. | PM + IT + Sales Director | Before Phase 1 Design, ideally now | Migration scope, RISK-003 | Blocking | Open — action needed: collect samples |
| OQ-003 | Does pre-sales conflict detection block at the sales rep's submission, or is it discovered by the pre-sales engineer after notification? | Explicitly flagged as UX-significant by both leadership documents; real incidents already occurred under the current informal process. | Rachel Kim's preference leans toward submission-time blocking, but undecided. | AS-002 | Continued double-booking, or a UX rebuild if wrong pattern is built first. | Product/PM + Sales Director + Pre-Sales | Phase 1 Design | Pre-sales visit request flow | High | Open |
| OQ-006 | Is there a data-residency requirement that constrains hosting region? | Must be resolved before hosting/infrastructure decisions are locked. | No mandate today; IT wants Legal's confirmation first (S9). | None | Wrong hosting region choice could create compliance exposure later. | Legal / Compliance | Before hosting region is locked (Phase 1 Design) | Hosting/NFR | High | Open |
| OQ-009 | Who are the named backup approvers for the Legal and Sales Director contract-approval stages, and what happens if a backup is also unavailable? | Legal flagged this as a real gap independent of the CRM project; without it, contracts can stall indefinitely. | No backups exist today for either role (S8). | None | Contracts sit unreviewed when a primary approver is out. | Legal + Sales leadership | Phase 1 Design | Contract approval workflow | Medium | Open |
| OQ-007 | Should company-wide business-record/audit-log retention align with Legal's 7-year contract-retention rule? | No company-wide policy exists today; IT explicitly wants one retention clock, not two. | Legal's 7-year rule is confirmed for contracts only (S8); general policy undefined (S9). | None | Inconsistent retention across record types; possible compliance gap. | Legal + IT | Phase 1 Design | Retention/NFR | Medium | Open |
| OQ-008 | Beyond signed-contract access (Legal/Finance/Sales Director only), are there other fields requiring restricted visibility (e.g., discount level, contract value, competitive notes)? | Determines full scope of field-level permission build. | One rule confirmed (S8); no broader list exists. | None | Under- or over-restrictive field permissions at launch. | Legal + Sales Director | Phase 1 Design | Field-level permissions | Medium | Open |
| OQ-010 | What is Finance's SLA for its conditional approval stage? | Legal's 3-day SLA excludes Finance; total contract-cycle time is unknown without it. | Laura Bennett: "I can't speak for their SLA" (S8). | None | Contract cycle-time expectations cannot be set or measured. | Finance | Phase 1 Design | Contract approval workflow | Medium | Open |
| OQ-011 | Should the stale-follow-up alert threshold remain fixed at 14 days, become configurable, or be tiered? | The 14-day figure may not match the failure mode (a 3-week undetected lapse) that motivated this feature. | See C-1. | AS-003 | Alerts too slow to prevent the exact scenario cited as the project's driver. | Sales Director | Phase 1 Design | Stale-opportunity alerting | Medium | Open |
| OQ-012 | Should reps get a self-service "my quota progress" view, distinct from the admin/leadership filter-by-rep dashboard? | Explicitly requested by a Sales Rep; not clearly covered by the current FR wording. | See C-4. | None | Rep-facing need goes unmet even though leadership dashboard ships. | Sales Director + Product | Phase 1 Design | Dashboard scope | Medium | Open |
| OQ-013 | Should sales be able to tag/rate lead quality back to Marketing? | Marketing has zero current feedback loop and cannot defend lead quality or ROI without it; not in the handover's FR list. | Requested directly by Marketing Ops Manager (S5). | None | Marketing ROI-measurement goal (S1 Problem 3) remains partially unmet even after launch. | Product + Sales Director + Marketing | Phase 1 Design | Lead management scope | Medium | Open — Proposed |
| OQ-015 | Should Phase 1 use per-tool local accounts (no SSO), or is standing up an identity provider now in scope? | No SSO exists today; login-experience design depends on this. | IT recommends per-tool accounts unless a separate IdP project is funded (S9). | None | Wrong assumption could require rework of login/access design or an unplanned IdP project. | IT + Leadership (budget owner) | Phase 1 Design | Authentication/NFR | Medium | Open |
| OQ-001 | Can website-form submissions auto-sync into the CRM without manual export? | Named a hard requirement by leadership; originally an open question in both S1 and S2. | **Answered**: IT confirms a straightforward real-time webhook, a few days of work once the CRM API is defined (S9). | — | Residual risk only in sequencing, not feasibility. | IT + Engineering | Phase 1 Design (sequencing only) | Lead intake | Low (residual) | Answered — evidence: S9 |
| OQ-014 | Is the 1,000-row bulk-import cap sufficient for actual migration volumes? | Ties directly to migration scoping; no source has validated the figure against real files. | Unvalidated figure from handover; IT needs samples to assess (S9). | None | Import limit could block a legitimate migration batch. | IT, once file samples are available | Phase 1 Design | Lead import, tied to OQ-005 | Low | Open |
| OQ-016 | Should Slack notification integration be firmly committed for Phase 1, given IT rates it as low-risk? | Exec Brief treats messaging integration as fully optional; IT's low-risk assessment may justify committing rather than deferring. | Slack confirmed as the sole company standard (S9); commitment status still "optional" per S1. | None | Missed low-cost adoption/usability win if left deferred without reason. | Product/PM + Sales Director | Phase 1 Design | Notifications | Low | Open |

---

## 7. Readiness Assessment and Recommended Next Steps

### 7.1 Readiness: **Draftable with gaps**

The functional core — Lead, Account, Opportunity, Pre-Sales, and Ecosystem Partner management — is well supported by both leadership documents and directly corroborated by the relevant stakeholder interviews, with no unresolved contradictions. This is enough to begin BRD/FRD drafting for those modules now, with visible `TBD` markers.

Contract Management is qualitatively well specified (Legal provided a full policy model) but is **blocked on one number** — the Finance-escalation value threshold — that Legal has stated she will not set unilaterally. Permissions, authentication, data residency, retention policy, and migration are all under-specified relative to a Phase 1 Design gate five sources (S1, S2, and three interviews) explicitly flag as needing resolution first.

A structural gap independent of any single question: **Finance has no seat at the table.** It is referenced as a required approver and as a party to a retention decision, but has no stakeholder interview and no entry in the handover's stakeholder table.

### 7.2 Recommended next elicitation activities, in order

1. **Interview Finance** (a named stakeholder gap) — specifically to resolve OQ-004 (escalation threshold) jointly with Legal and the Sales Director, and OQ-010 (Finance SLA).
2. **Collect the file samples IT requested** — representative rep spreadsheets, the Ecosystem Manager's partner Excel, and Marketing's lead export — as the prerequisite to closing OQ-005 and OQ-014.
3. **Get explicit decisions from the Sales Director** on OQ-002 (visibility default), OQ-011 (stale-alert threshold), and OQ-012 (rep quota view) — all three sit with the same decision owner and could reasonably be resolved in one working session.
4. **Get a Product/PM decision** on OQ-003 (conflict-detection timing), informed by Rachel Kim's account of prior incidents, since this is described by leadership itself as a significant UX fork.
5. **Route the compliance pair (OQ-006 residency, OQ-007 retention) to Legal** together, since both were raised by IT as needing Legal's sign-off and both affect infrastructure decisions.
6. **Confirm or explicitly defer** the two Proposed-but-unscoped items (OQ-013 lead-quality tagging, OQ-016 Slack commitment) so Phase 1 scope is unambiguous going into design.

Until items 1–4 above are resolved, the Contract Management and Permissions/NFR sections of the FRD should carry explicit `TBD` blocks rather than invented defaults.
