# FatTalent Management Playbook

**Document ID:** `fattalent.management.playbook.agentx.md`  
**Audience:** Builders of the core CRM/ATS-like surfaces and the default persistence layer  
**Product:** FatTalent Management (System of Record)  
**agentx:** fattalent-management  
**Status:** `system_of_record: true`, `default: true`  
**Implements:** `TalentManagementPort` (see `fattalent.management.domain.agentx.md`)  
**Last updated:** 2026-06-16

---

## Mission

This is the **mini Bullhorn**.

FatTalent Management is a lightweight, always-available System of Record for the core recruiting objects. It exists so that the entire FatTalent product suite (Listing + Assessment + future automations) can be used **immediately** without requiring a customer to connect Bullhorn or Workday on day one.

It is also the **reference implementation** of `TalentManagementPort`. All other adapters (Bullhorn, Workday) must satisfy the same contract so that higher-level products remain interchangeable.

---

## Owns (Core Entities)

| Entity            | Description | Key Relationships |
|-------------------|-------------|-------------------|
| `Company`         | Tenant / customer organization. Branding, settings, integrations config. | 1—* Job, 1—* User (internal), 1—* Candidate (via applications) |
| `Job`             | Requisition / opening. Title, description, requirements, status, publish settings. | *—1 Company, 1—* Application |
| `Candidate`       | Person in the system. Profile, resume text/blobs, contact info, source. | 1—* Application |
| `Application`     | Instance of a Candidate applying to a Job. Status, stage, source channel. | *—1 Job, *—1 Candidate, 0—* AssessmentResult |
| `AssessmentResult`| Structured output from Geni (or future assessors) attached to an Application or Candidate. | *—1 Application (or Candidate), contains the canonical assessment schema |
| `Activity`        | Timeline events (status changes, notes added, assessment attached, sync events). | *—1 (Job \| Candidate \| Application) |
| `Note`            | Free-text or rich notes by recruiters/staff. Can hold adapter-synced content (e.g. Bullhorn notes). | *—1 (any owned entity) |

---

## Capabilities (The Port Surface — also see domain playbook)

The following capabilities **must** be implemented. Higher-level products (Listing, Assessment) and future AI agents call these, never raw tables or vendor APIs.

**Job:**
- `job.create(input)`
- `job.update(id, patch)`
- `job.search(filters, pagination)`
- `job.get(idOrSlug)`

**Candidate:**
- `candidate.create(input)`
- `candidate.update(id, patch)`
- `candidate.search(filters, pagination)`
- `candidate.get(id)`

**Application:**
- `application.create(input)`  // typically includes job + candidate linkage
- `application.update(id, patch)`
- `application.search(...)`
- `application.get(id)`

**Assessment:**
- `assessment.attach(applicationId, result)`  // stores the canonical assessment output + run metadata
- `assessment.get(applicationId)` or by candidate

Additional supporting:
- `activity.log(...)`
- `note.create(...)`

All methods are **tenant-scoped** (the caller context carries the tenant/company).

---

## Persistence (BREEZ Default)

- **Primary:** Postgres via Drizzle ORM (in `packages/management`).
- **Initial bootstrap:** May start with file-backed JSON (like early Geni) for fast local iteration, then swap to Drizzle with zero change to the port interface.
- Schema evolution is governed by the Zod domain types in `@fattalent/domain`. Migrations are derived from or validated against those types.
- Soft deletes + audit timestamps on all mutable entities.

See `fattalent.management.domain.agentx.md` for the authoritative entity shapes.

---

## Default Behavior & Seeding

- Every new tenant gets a minimal Company record.
- A small set of demo Jobs can be seeded (used by the three-card demo home page).
- The "Healthcare Cloud Architect" job from the demo flow must exist in seed data for reproducible vertical slices.

---

## Events (Internal)

Management may publish internal domain events for:
- Job published / closed
- Candidate created / merged
- Application stage changed
- Assessment attached

These can feed Listing (for cache invalidation), future automations, and adapter sync queues.

---

## Adapter Relationship (Crucial)

FatTalent Management is **one** implementation of the port.

- Bullhorn adapter (`bullhorn.management.adapter.agentx.md`) maps:
  - Job ↔ Bullhorn JobOrder
  - Candidate ↔ Bullhorn Candidate
  - Application ↔ Bullhorn JobSubmission
  - AssessmentResult ↔ Bullhorn Note (or custom object)

- Workday adapter (`workday.management.adapter.agentx.md`) maps:
  - Job ↔ Workday JobRequisition
  - Candidate ↔ Workday Candidate
  - Application ↔ Workday CandidateApplication
  - AssessmentResult ↔ Workday TalentAssessmentAttachment

**At runtime**, a tenant is configured to use one (or more, with precedence) backing store. The `SystemOfRecordFactory` or equivalent returns the correct port implementation. Listing and Assessment are injected with the port and never import the concrete class.

---

## UI / Management Console Surfaces

The "Talent Management" card in the demo opens an internal tool (protected) that shows:

- Jobs list + create
- Candidates (global or per-job pipeline)
- Applications with stage kanban or list
- Assessment Results attached to applications/candidates (view full evidence, scores, questions)

These surfaces are built in `apps/ui` (or a dedicated management sub-app) using the same port the public products use. This proves interchangeability: flip the tenant config to Bullhorn adapter and the same UI should continue to work (modulo any Bullhorn-specific slow paths or rate limits).

---

## Non-Negotiables

1. **It is the reference port impl.** If a capability or entity shape is missing here, the adapters will also be incomplete. Fix the contract + reference impl together.
2. **Always usable standalone.** The demo, tests, and new customer onboarding must work with only FatTalent Management (no external ATS/HRIS).
3. **Tenant isolation is absolute.** Every query and mutation must be filtered by the caller's tenant. Cross-tenant reads are a security incident.
4. **No business logic leakage.** Scoring, recommendation, gap analysis, interview question generation live in the Assessment product + Geni service — not here. Management is a dumb (but typed) store with basic workflow state (application status, etc.).
5. **Write-through or sync is adapter concern.** When an adapter is primary, the management layer may act as cache or write buffer, but the adapter owns the mapping and eventual consistency strategy.

---

## Related

- `fattalent.management.domain.agentx.md` — Entity schemas, the Port interface itself, DTOs
- `fattalent.platform.playbook.agentx.md` — The architectural rule and build plan
- `bullhorn.management.adapter.agentx.md`
- `workday.management.adapter.agentx.md`
- `fattalent.listing.playbook.agentx.md` and assessment playbooks (consumers of this SoR)