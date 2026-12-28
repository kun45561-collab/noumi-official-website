---
name: architecture-design
description: Propose 2 to 3 concrete architectural options with explicit interface boundaries, tradeoffs, and a before/after system diagram before writing production code. Use when introducing a new subsystem, refactoring cross-cutting boundaries, or changing data ownership or integration patterns. Not for single-ticket task plans (use ticket-to-plan) or documenting already-decided ADRs (use glossary-and-decisions).
---

# Architecture Design

Inspect the current system boundaries, compare 2–3 concrete architectural options with clear interface contracts and tradeoffs, visualize the shift with a diagram, and get human sign-off before implementation begins.

## Operating Rules

- **Ground every option in the real codebase.** Read existing module boundaries, data schemas, deployment configs, and `AGENTS.md`/`replit.md` before proposing changes.
- **Lead with interfaces and ownership.** Define what each component owns, what crosses the boundary (types, events, APIs, tables), and what stays hidden inside.
- **Show real alternatives, not strawmen.** Present 2–3 genuinely viable designs (for example: minimal incremental change vs. clean boundary extraction vs. event-driven decoupling). Make the tradeoffs honest.
- **Get sign-off before coding.** Do not create production files or refactor modules until the user picks an option.

## Workflow

### 1. Map the Current Architecture

Inspect the repository to document the baseline:
- Entry points, core modules/services, and data stores involved
- Current dependencies, coupling points, and pain points (cite exact file paths)
- Hard constraints: runtime environment, latency/scale requirements, backward compatibility, deployment model, and team ownership

### 2. Design 2–3 Concrete Options

For each option, specify:
1. **Core boundary & ownership:** Which module/service owns which state and invariants.
2. **Public interface sketch:** Concrete function signatures, HTTP/RPC endpoints, event payloads, or table schemas at the boundary.
3. **Migration path:** How to move from the current state without breaking existing callers or data.
4. **Explicit tradeoffs** across:
   - Implementation & cognitive complexity
   - Migration and rollout risk
   - Testability in a local sandbox
   - Operational and maintenance cost

### 3. Compare Side by Side & Visualize

Present a compact comparison table:

| Dimension | Option 1: <Name> | Option 2: <Name> | Option 3: <Name> |
| --- | --- | --- | --- |
| Boundary / ownership | ... | ... | ... |
| Complexity | Low / Med / High | ... | ... |
| Migration risk | ... | ... | ... |
| Testability | ... | ... | ... |
| Operational cost | ... | ... | ... |

Include a clean **Before vs. After** Mermaid diagram (or inline SVG if presenting an HTML document) showing the recommended option's components, data flow, and changed boundaries. Keep diagrams focused—6 to 10 nodes maximum so they remain legible.

### 4. Recommend & Ask for Sign-Off

State your recommended option and why it best fits the project's constraints, along with the main reason a team might choose one of the other options instead.

Ask the user to:
1. Confirm the chosen option (or request a hybrid).
2. Decide whether to record the approved architecture as an ADR in `docs/adr/` (using `glossary-and-decisions` if installed, or writing a concise ADR directly) before moving to planning or implementation.
