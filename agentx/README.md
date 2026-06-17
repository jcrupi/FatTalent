# FatTalent AgentX Playbooks

AI-agent-oriented design and planning documents for the FatTalent talent platform.

**Architecture:** BREEZ (Bun + React + Elysia + Eden + Zod — canonical definition: sibling `BREEZ-APPS/fatapps-designer/agentx/breeze-code.design.agentx.md`), evolving to Drizzle + Postgres, multi-LLM via OpenAI/Anthropic/Gemini, BetterAuth + AuthZen + Topaz governance

---

## The Master Rule

> FatTalent Management is a lightweight built-in system of record.  
> Bullhorn and Workday are alternative implementations of the same `TalentManagementPort`.  
> Talent Listing and Talent Assessment **never know** which system of record is underneath.
>
> This keeps FatTalent, Bullhorn, and Workday **completely interchangeable** from the perspective of the AI apps.

Every document in this folder exists to make that rule implementable, testable, and non-negotiable.

---

## Current Status (as of build)

The core monorepo has been built following these playbooks:

- Full BREEZ structure (root workspaces, packages/domain, core-ports, management, assessment-engine, apps/api + apps/ui)
- Default FatTalent Management (in-memory reference implementation of the port) with seeded "Healthcare Cloud Architect" demo job
- Geni Assessment Engine (stub returning the exact canonical 86% strong_match result defined in the spec)
- Elysia API exposing public listing, apply, assess, and attach endpoints — all going through the port
- Beautiful React + Tailwind UI with the three giant cards + full vertical slice (Listing → Apply → Geni Assessment → attach result to Management)

**To run the built system:**

```bash
cd FatTalent
bun install
bun dev
```

- UI: http://localhost:5173 (three cards + interactive demo flows)
- API: http://localhost:3000 (with /docs)

The entire "Healthcare Cloud Architect" flow works end-to-end today using only the default SoR.

---

## Playbook Catalog

| File | Purpose | Key Consumers |
|------|---------|---------------|
| `fattalent.platform.playbook.agentx.md` | Top-level architecture, BREEZ stack, full build plan (Phases 0-10), non-negotiables, monorepo layout | All builders, architects, security reviewers |
| `fattalent.listing.playbook.agentx.md` | Talent Listing product: public/embedded job sites, application intake, assessment launch, events | UI, API, embed/widget teams |
| `fattalent.assessment.playbook.agentx.md` | Talent Assessment product: owns FitScore/Evidence/GapAnalysis/InterviewQuestions, canonical output schema | Assessment runners, reporting, widget |
| `fattalent.management.playbook.agentx.md` | The "mini Bullhorn" default SoR. Owns Company/Job/Candidate/Application/AssessmentResult/Activity/Note. Capabilities list. | Management console, seed data, reference port impl |
| `fattalent.talent.domain.agentx.md` | **Authoritative** Talent Domain model: Zod entities, grouped `TalentManagementPort`, SoR mappings (FatTalent / Workday / Bullhorn). Supersedes entity shapes in `fattalent.management.domain.agentx.md`. | **Everyone** — this is the shared language |
| `fattalent.management.domain.agentx.md` | Legacy management-focused domain notes. Refer to `fattalent.talent.domain.agentx.md` for canonical schemas and port. | Historical reference |
| `fattalent.assessment.widget.agentx.md` | Customer-embeddable Geni Assessment Widget (data attributes, CDN script, flow, callbacks) | Frontend embed, CDN build, customer docs |
| `bullhorn.management.adapter.agentx.md` | Bullhorn adapter: mappings (JobOrder, Candidate, JobSubmission, Note), read/write strategy, auth, testing | Integration team, contract tests |
| `workday.management.adapter.agentx.md` | Workday adapter: mappings (JobRequisition, Candidate, CandidateApplication, TalentAssessmentAttachment), considerations for HCM/Recruiting split | Integration team, enterprise customers |
| `geni.assessment.service.agentx.md` | The AI engine: input/output schemas, **binding prompt contract** ("Never invent experience"), multi-provider strategy, evidence rules | AI engineers, prompt reviewers, quality fixtures |

---

## How to Use These Documents

1. **Before writing code** that touches jobs, candidates, applications, assessments, or the public listing surfaces, read:
   - `fattalent.platform.playbook.agentx.md` (especially the build plan and the master rule)
   - `fattalent.talent.domain.agentx.md` (the port and shapes)

2. **Before touching AI/scoring logic or the widget**, additionally read:
   - `geni.assessment.service.agentx.md`
   - `fattalent.assessment.playbook.agentx.md`
   - `fattalent.assessment.widget.agentx.md`

3. **Before implementing or modifying an adapter**, read its dedicated adapter playbook + the domain/port contract.

4. **For security, governance, or release review**, start with the platform playbook and adapt patterns from the GeniusMatch `security-review.playbook.agentx.md`.

---

## Build / Implementation Order (Recommended)

See the detailed phases in `fattalent.platform.playbook.agentx.md`. High-level sequence:

1. Scaffold BREEZ monorepo (Bun workspaces, apps/api + apps/ui, packages/domain, packages/core-ports, management, adapters-*, assessment-engine).
2. Define domain + port in `@fattalent/domain` and `@fattalent/core-ports`.
3. Implement default FatTalent Management (reference port impl) — can start JSON-backed, migrate to Drizzle/Postgres with zero change to consumers.
4. Build Geni Assessment Service (prompt contracts + multi-LLM + Zod validation).
5. Build Talent Assessment product surfaces + attach path through the port.
6. Build Talent Listing (hosted + embedded) that creates via port and launches assessment.
7. Build the assessment widget (CDN bundle).
8. Implement Bullhorn and/or Workday adapters + contract tests proving interchangeability.
9. Build the three-card demo home page + the full "Healthcare Cloud Architect" vertical slice (works with default SoR, and with adapters swapped via config).
10. Add events, governance (BetterAuth/AuthZen), observability, security hardening.

At every step, the test of correctness is: **can I swap the backing SoR (via config) without changing Listing or Assessment code?**

---

## Demo Vertical Slice (Must Remain Reproducible)

The canonical customer journey that all playbooks must support:

```
Home (3 cards)
  → Talent Listing (apply to "Healthcare Cloud Architect")
    → Candidate uploads resume
      → Geni Assessment (example 86% strong_match)
        → Talent Management (Candidate record, Application record, Assessment attached)
          → (optional) Bullhorn or Workday sync via adapter
```

Seed data must include the demo job and a baseline tenant so a new developer (or AI agent) can run the slice with `bun dev` and no external services (except optional LLM keys for real assessment runs).

---

## Relationship to GeniusMatch / geni-v2

FatTalent is a new product line built on the same BREEZ architectural philosophy proven in geni-v2:

- Bun-only runtime
- React + Elysia + Eden for end-to-end type safety
- Zod domain-driven design
- Prompt contracts and live/playbook-driven AI behavior (where applicable)
- Port/adapter/hexagonal boundaries for pluggable systems of record
- AgentX-style documentation as the source of truth for AI builders

When in doubt, the spirit of the geni-v2 architecture docs, the security-review playbook, **and the canonical BREEZ definition + architecture diagram in BREEZ-APPS/fatapps-designer/agentx/** (especially `breeze-code.design.agentx.md` and `agentx_breez_architecture.html`) should be adapted here rather than reinvented.

---

## Maintenance

- These `.agentx.md` files are **design intent**. They are not automatically compiled into code (yet), but they are the binding specification for what the code must do.
- When the domain changes, update `fattalent.talent.domain.agentx.md` first, then propagate.
- When a new capability or product is added, create a matching playbook and link it from the platform doc and this README.
- Major refactors or new adapters should have their own planning `.agentx.md` (following the pattern of the geni-v2 refactor plans) before implementation begins.

---

**Last Updated:** 2026-06-16  
**Maintained by:** AgentX / BREEZ builders for FatTalent

Read the platform playbook. Respect the port. Never invent experience.
