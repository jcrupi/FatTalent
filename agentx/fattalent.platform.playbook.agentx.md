# FatTalent Platform Playbook

**Document ID:** `fattalent.platform.playbook.agentx.md`  
**Audience:** AI builders (AgentX / BREEZ), architects, implementation agents  
**Product:** FatTalent (Talent Acquisition Platform)  
**Architecture:** BREEZ (Bun + React + Elysia + Eden + Zod; see canonical definition in sibling BREEZ-APPS/fatapps-designer/agentx/breeze-code.design.agentx.md), with Drizzle + Postgres evolution, multi-LLM, BetterAuth + AuthZen + Topaz  
**Last updated:** 2026-06-16

---

## Mission

FatTalent is a modern, AI-native talent platform composed of three interchangeable products:

- **Talent Listing**: Public/embedded job sites that capture applications and launch assessments.
- **Talent Assessment**: AI-powered candidate evaluation (fit scoring, gap analysis, evidence-backed recommendations, interview question generation). Powered by Geni.
- **Talent Management**: Lightweight built-in System of Record ("mini Bullhorn"). Pluggable with real ATS/HRIS via adapters.

The platform is deliberately designed so that **Listing and Assessment are completely decoupled from the underlying system of record**.

---

## Build Plan (BREEZ Implementation)

This section defines the **canonical plan** any AgentX/BREEZ builder must follow when implementing or extending FatTalent.

### Guiding Architectural Rule (Non-Negotiable)

> **FatTalent Management is a lightweight built-in system of record.**  
> **Bullhorn and Workday are alternative implementations of the same `TalentManagementPort`.**  
> **Talent Listing and Talent Assessment never know which system of record is underneath.**  
> 
> This keeps FatTalent, Bullhorn, and Workday **completely interchangeable** from the perspective of the AI apps and customer surfaces.

Any code that violates this (direct coupling to a concrete SoR, hard-coded Bullhorn fields in listing flows, etc.) is **architecturally incorrect** and must be rejected in review.

### Phase 0 — Repository Scaffolding (BREEZ Monorepo)

1. Initialize Bun workspace at FatTalent root.
2. Standard structure:

```text
FatTalent/
├── apps/
│   ├── ui/                    # React + Vite (or Eden-powered) customer demo + internal tools
│   ├── api/                   # Elysia backend (BREEZ API layer)
│   └── widget/                # (optional) Standalone widget bundle for CDN
├── packages/
│   ├── domain/                # @fattalent/domain — Zod schemas + pure TS types (Job, Candidate, Application, AssessmentResult, etc.)
│   ├── core-ports/            # @fattalent/core-ports — TalentManagementPort interface + DTOs
│   ├── management/            # @fattalent/management — FatTalent Management implementation (default SoR)
│   ├── adapters-bullhorn/     # @fattalent/adapter-bullhorn — Bullhorn impl of TalentManagementPort
│   ├── adapters-workday/      # @fattalent/adapter-workday — Workday impl of TalentManagementPort
│   ├── assessment-engine/     # @fattalent/assessment-engine — Geni service (prompt contracts, multi-provider)
│   └── ui-components/         # Shared React components + widget host logic
├── agentx/                    # This knowledge base (immutable design intent)
├── playbooks/                 # Live runtime playbooks (if using compiled prompt/runtime config pattern)
├── scripts/
├── package.json               # Root workspaces
└── bun.lock
```

3. Enforce **Bun only**. No node/npm in build/dev paths. All scripts use `bun run`.
4. Add root scripts for dev, build, test, seed, typecheck across workspaces.
5. Set up shared TypeScript config, eslint, and path aliases (`@fattalent/*`).

### Phase 1 — Domain & Ports (Foundation)

1. Define all core entities in `@fattalent/domain` using Zod-first DDD (see `fattalent.management.domain.agentx.md`).
2. Define the `TalentManagementPort` interface + supporting ports (in `@fattalent/core-ports`).
3. Implement the **default** `FatTalentManagement` in `@fattalent/management` (Drizzle + Postgres or initial JSON for speed).
4. Create adapter skeletons for Bullhorn and Workday (implement the port; start with read-heavy, make write configurable).
5. Create a **SystemOfRecordSelector** / factory that Listing and Assessment use via dependency injection (never import concrete classes).

### Phase 2 — Talent Management (The Mini-Bullhorn)

See dedicated playbook `fattalent.management.playbook.agentx.md`.

- Owns Company, Job, Candidate, Application, AssessmentResult, Activity, Note.
- Exposes capability surface: `job.create`, `job.search`, `candidate.create`, `application.create`, `assessment.attach`, etc.
- Must pass the port contract tests (any adapter must satisfy the same tests).

### Phase 3 — Talent Listing

See `fattalent.listing.playbook.agentx.md`.

- Public routes: `/talent/:tenant/jobs`, `/talent/:tenant/jobs/:slug`
- Hosted + embedded + widget modes.
- On application submit → emits `application.submitted` + `candidate.created`.
- Assessment launch calls into Assessment product (never talks directly to a concrete SoR).

### Phase 4 — Talent Assessment + Geni Engine

See `fattalent.assessment.playbook.agentx.md` and `geni.assessment.service.agentx.md`.

- Input: job + candidate + resume (structured).
- Output: strict schema with `overallFitScore`, `recommendation`, `matchedSkills`, `missingSkills`, `gaps`, `evidence`, `interviewQuestions`.
- Prompt contract: "Never invent experience."
- Produces `assessment.completed` event.
- Widget (`fattalent.assessment.widget.agentx.md`) is customer-embeddable and follows the flow: Load Job → Upload Resume → Run Assessment → Display Result → (optional) Save Result back through the port.

### Phase 5 — Adapters & Interchangeability

- Bullhorn adapter: maps `JobOrder` ↔ Job, `Candidate` ↔ Candidate, `JobSubmission` ↔ Application, `Note` ↔ Assessment.
- Workday adapter: maps `JobRequisition`, `Candidate`, `CandidateApplication`, `TalentAssessmentAttachment`.
- Sync strategy: read always enabled; write is configurable per tenant/install (feature flag or tenant config).
- All adapters must implement the **exact same** `TalentManagementPort`. Listing + Assessment only ever call the port.

### Phase 6 — Governance, Auth, Multi-Tenancy

- **BetterAuth** for session/auth.
- **AuthZen** or policy engine for fine-grained authorization (org/tenant scoping).
- **Topaz** (or equivalent) for relationship-based access if needed for complex candidate sharing.
- Every read/write through the port is tenant-scoped. Cross-tenant leakage is a blocking defect.

### Phase 7 — AI Layer (Multi-Provider)

- Support OpenAI, Anthropic, Gemini via a thin abstraction (or Vercel AI SDK where it fits the BREEZ purity preference).
- Assessment service must be prompt-contract driven (see `geni.assessment.service.agentx.md`).
- Temperature 0 for scoring/recommendation paths. Structured outputs + Zod validation mandatory.
- Never allow candidate-supplied content to override system instructions (prompt injection defenses).

### Phase 8 — Demo & Vertical Slice

Build the sample home page (three giant cards) as the first customer-facing surface:

1. Talent Listing card → opens hosted listing demo.
2. Talent Assessment card → opens standalone or widget assessment runner (uses Geni service directly or via API).
3. Talent Management card → opens internal CRM-like view (jobs/candidates/applications/assessment results).

**Demo Flow (must be reproducible):**

```
Talent Listing
  ↓ (apply to "Healthcare Cloud Architect")
Candidate uploads resume
  ↓
Geni Assessment (86% Match example)
  ↓
Talent Management
  - Candidate Record created
  - Application Record created
  - AssessmentResult attached
  ↓ (optional toggle)
Bullhorn Sync  (or Workday Sync) via adapter
```

The demo must be runnable with the **default** FatTalent Management (no external ATS required), and also demonstrable with one adapter swapped in.

### Phase 9 — Events, Observability, Extensibility

- Define and implement event bus (in-process for v1, pluggable later): `application.submitted`, `candidate.created`, `assessment.completed`.
- Products publish events; other systems (or future automations) subscribe.
- All AI calls and port operations are instrumented (latency, token usage, errors, tenant).

### Phase 10 — Hardening & Governance

- Security review using patterns from `security-review.playbook.agentx.md` (adapt for FatTalent surfaces).
- Rate limiting on public intake and assessment launch.
- Auth fail-safes in production.
- Zod everywhere for boundaries.
- Playbook-driven prompts (consider `playbooks/` live pattern for assessment rubric).

---

## Products Overview

| Product              | agentx:               | Purpose                              | Key Events Published       |
|----------------------|-----------------------|--------------------------------------|----------------------------|
| Talent Listing       | fattalent-listing     | Publish jobs, capture apps, launch assessments | application.submitted, candidate.created |
| Talent Assessment    | fattalent-assessment  | Evaluate, score, recommend, store evidence | assessment.completed |
| Talent Management    | fattalent-management  | Built-in SoR (default). Mini-Bullhorn. | (domain events internally) |

See individual playbooks for details.

---

## Systems of Record

- **Default**: FatTalent Management (always present, lightweight).
- **Alternatives** (via port): Bullhorn, Workday.
- Selection: runtime / tenant configuration. Never compile-time coupling.

---

## Technology (BREEZ + Evolution)

**Frontend (customer + internal):**
- React + Vite (or Eden-powered client)
- Shared components via packages
- Widget delivery via CDN script + data attributes

**Backend:**
- Bun runtime (sole)
- Elysia (API)
- Eden Treaty (end-to-end types from backend → frontend/widget host)
- Drizzle ORM + Postgres (primary persistence for management + results)

**AI:**
- OpenAI, Anthropic (Claude), Gemini
- Prompt contracts + structured output + Zod validation
- Temperature 0 on deterministic paths (scoring, extraction)

**Governance & Platform:**
- BetterAuth (auth)
- AuthZen / policy (authorization)
- Topaz (if RBA/relationship rules needed)
- Event-driven boundaries between products

**Data & Domain:**
- `@fattalent/domain` — Zod schemas are the source of truth
- Ports first (hexagonal) — concrete SoR last

---

## Repository Layout (Target)

```
FatTalent/
├── agentx/                                  # ← You are here
│   ├── fattalent.platform.playbook.agentx.md
│   ├── fattalent.listing.playbook.agentx.md
│   ├── ...
│   └── README.md
├── apps/
│   ├── ui/                                  # Demo + management console
│   ├── api/                                 # Elysia services
│   └── widget-server/ (optional)
├── packages/
│   ├── domain/
│   ├── core-ports/
│   ├── management/
│   ├── adapters-*/
│   └── assessment-engine/
├── playbooks/ (future live assessment rubrics, etc.)
└── ...
```

---

## Non-Negotiables

1. **Port Abstraction is Sacred.** Listing and Assessment import only from `core-ports`. They may not import from `management` or any adapter.
2. **Default SoR is always usable.** You can run the entire vertical slice (Listing → Assessment → Management) with zero external integrations.
3. **Demo parity.** The three-card home page + Healthcare Cloud Architect flow must work end-to-end on day one of implementation.
4. **Evidence, never invention.** Geni Assessment Service explicitly forbids hallucinating experience (see its playbook).
5. **BREEZ purity.** Bun is the only runtime. Eden for type flow. Zod for all contracts. No LangChain-style heavy frameworks unless explicitly justified and isolated.
6. **Multi-LLM from the start.** Assessment engine must support provider switching without changing calling code.

---

## Related Agentx Documents (within this repo)

- `fattalent.listing.playbook.agentx.md`
- `fattalent.assessment.playbook.agentx.md`
- `fattalent.management.playbook.agentx.md`
- `fattalent.management.domain.agentx.md`
- `fattalent.assessment.widget.agentx.md`
- `bullhorn.management.adapter.agentx.md`
- `workday.management.adapter.agentx.md`
- `geni.assessment.service.agentx.md`

External reference patterns (from GeniusMatch/geni-v2):
- `geni.architecture.agentx.md` (BREEZ origin)
- `security-review.playbook.agentx.md`
- Monorepo and refactor plans

---

**Remember:** The value of FatTalent is not any single ATS integration. It is the **AI products (Listing + Assessment) that work uniformly no matter which system of record is chosen**. Build the boundary correctly once; every future adapter and every customer integration inherits the power.