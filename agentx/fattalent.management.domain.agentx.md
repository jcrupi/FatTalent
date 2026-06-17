# FatTalent Management Domain & Port

**Document ID:** `fattalent.management.domain.agentx.md`  
**Audience:** All AI builders and runtime code touching jobs, candidates, applications, or assessments  
**Purpose:** Authoritative source for core entities (Zod + TS) and the `TalentManagementPort` abstraction  
**Shared across:** FatTalent Management (default), Bullhorn adapter, Workday adapter, Listing, Assessment, future agents  
**Last updated:** 2026-06-16

---

## Why This Exists

FatTalent, Bullhorn, and Workday must be **interchangeable** underneath the AI products.

The only way to guarantee that is:

1. A single, strict set of **domain types** (Zod schemas in `@fattalent/domain`).
2. A single **port interface** (`TalentManagementPort`) that every system of record implements.
3. Higher-level products (`Listing`, `Assessment`) import **only** from this domain and the port — never a concrete SoR.

This file is the contract. Code that drifts from these shapes or bypasses the port will be rejected in architecture review.

---

## Core Entities (Zod-First)

All entities live in `@fattalent/domain`. Example shapes (authoritative version is the code; this is the spec):

### Company

```ts
const Company = z.object({
  id: z.string().uuid(),
  tenant: z.string(),           // e.g. "acme-health"
  name: z.string(),
  domain: z.string().optional(),
  branding: z.object({
    logoUrl: z.string().url().optional(),
    primaryColor: z.string().optional(),
    // ...
  }).optional(),
  settings: z.object({
    defaultSystemOfRecord: z.enum(['fattalent', 'bullhorn', 'workday']),
    // adapter-specific config lives here or in a separate encrypted store
  }).partial().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})
```

### Job

```ts
const Job = z.object({
  id: z.string().uuid(),
  tenant: z.string(),
  slug: z.string(),             // URL-safe, unique per tenant
  title: z.string(),
  description: z.string(),
  descriptionHtml: z.string().optional(),
  location: z.string().optional(),
  employmentType: z.enum(['FULL_TIME','PART_TIME','CONTRACT','TEMP','OTHER']).optional(),
  requirements: z.array(z.string()).default([]),
  status: z.enum(['DRAFT','OPEN','CLOSED','ARCHIVED']),
  publishedAt: z.string().datetime().optional(),
  sourceSystem: z.enum(['fattalent','bullhorn','workday']).default('fattalent'),
  sourceId: z.string().optional(), // external id when adapter-backed
  // ...
})
```

### Candidate

```ts
const Candidate = z.object({
  id: z.string().uuid(),
  tenant: z.string(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string().optional(),
  resumeText: z.string().optional(),
  resumeUrl: z.string().url().optional(),
  source: z.string().optional(), // 'hosted-apply', 'bullhorn-import', etc.
  externalId: z.string().optional(),
  // ...
})
```

### Application

```ts
const Application = z.object({
  id: z.string().uuid(),
  tenant: z.string(),
  jobId: z.string().uuid(),
  candidateId: z.string().uuid(),
  status: z.enum(['NEW','SCREENING','INTERVIEW','OFFER','REJECTED','HIRED','WITHDRAWN']),
  stage: z.string().optional(),
  source: z.enum(['hosted','embedded','widget','import']).default('hosted'),
  appliedAt: z.string().datetime(),
  // ...
})
```

### AssessmentResult (attached, not the run log)

```ts
const AssessmentResult = z.object({
  id: z.string().uuid(),
  tenant: z.string(),
  applicationId: z.string().uuid().optional(),
  candidateId: z.string().uuid().optional(),
  jobId: z.string().uuid(),
  overallFitScore: z.number().min(0).max(100),
  recommendation: z.enum(['strong_match','good_match','moderate_match','weak_match','not_recommended']),
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  gaps: z.array(z.object({
    area: z.string(),
    detail: z.string(),
    severity: z.enum(['low','medium','high']),
    mitigation: z.string().optional(),
  })),
  evidence: z.array(z.object({
    claim: z.string(),
    source: z.enum(['resume','conversation','other']),
    excerpt: z.string(),
    confidence: z.number().min(0).max(1),
  })),
  interviewQuestions: z.array(z.string()),
  summary: z.string().optional(),
  provider: z.string(),
  model: z.string(),
  assessedAt: z.string().datetime(),
  rawRunId: z.string().optional(), // link to full AssessmentRun for audit
})
```

### Activity & Note (lightweight)

Omitted for brevity — standard audit/timeline shapes. Every mutation of the above should produce an Activity record.

---

## The Port Interface (TalentManagementPort)

This is the **only** surface that Listing, Assessment, and higher-level agents may use.

```ts
// packages/core-ports/src/talent-management.port.ts
export interface TalentManagementPort {
  // Jobs
  jobs(query?: JobQuery): Promise<Job[]>
  job(idOrSlug: string): Promise<Job | null>
  createJob(input: CreateJobInput): Promise<Job>
  updateJob(id: string, patch: Partial<UpdateJobInput>): Promise<Job>

  // Candidates
  candidates(query?: CandidateQuery): Promise<Candidate[]>
  candidate(id: string): Promise<Candidate | null>
  createCandidate(input: CreateCandidateInput): Promise<Candidate>
  updateCandidate(id: string, patch: Partial<UpdateCandidateInput>): Promise<Candidate>

  // Applications
  applications(query?: ApplicationQuery): Promise<Application[]>
  application(id: string): Promise<Application | null>
  createApplication(input: CreateApplicationInput): Promise<Application>
  updateApplication(id: string, patch: Partial<UpdateApplicationInput>): Promise<Application>

  // Assessments (results attached to apps/candidates)
  assessments(query?: AssessmentQuery): Promise<AssessmentResult[]>
  attachAssessment(input: AttachAssessmentInput): Promise<AssessmentResult>
  getAssessment(applicationId?: string, candidateId?: string): Promise<AssessmentResult | null>

  // Optional but recommended for rich timelines
  logActivity(input: LogActivityInput): Promise<Activity>
  createNote(input: CreateNoteInput): Promise<Note>
}
```

**Query and Input types** are also defined in the domain package with Zod schemas (for validation at boundaries).

---

## Usage Rule (Enforced by Architecture)

**Allowed (examples):**

```ts
// In Listing or Assessment services
import { TalentManagementPort, Job } from '@fattalent/core-ports'
import type { AssessmentResult } from '@fattalent/domain'

export class AssessmentOrchestrator {
  constructor(private port: TalentManagementPort) {}

  async runAndAttach(jobId: string, candidateId: string, resume: Resume) {
    const job = await this.port.job(jobId)
    const candidate = await this.port.candidate(candidateId)
    const result = await geniAssess({ job, candidate, resume })
    await this.port.attachAssessment({ applicationId, ...result })
    // publish event
  }
}
```

**Forbidden:**

- `import { FatTalentManagementRepo } from '@fattalent/management'`
- `import { BullhornClient } from '@fattalent/adapter-bullhorn'`
- Any raw SQL or vendor SDK calls inside Listing/Assessment code paths
- Hard-coding field names that only exist in one SoR (e.g. `jobOrderId`, `requisitionNumber`)

---

## Mapping Strategy (for Adapter Authors)

Each adapter must produce **faithful** projections into the canonical domain types.

See dedicated adapter playbooks for exact field mappings:

- `bullhorn.management.adapter.agentx.md`
- `workday.management.adapter.agentx.md`

General principles:
- Prefer lossy-but-safe projection over inventing fields.
- Preserve external IDs in `sourceSystem` + `sourceId` (or equivalent) so sync can round-trip.
- When the external system is write-primary, the adapter may return "virtual" entities that are hydrated on read; writes go through the adapter to the external system (with optional local mirror for performance/audit).

---

## Validation & Invariants

- All port inputs/outputs must be validated with the domain Zod schemas at the boundary (Elysia routes, service methods, adapter edges).
- Tenant is **always** present and verified in context; the port implementation must not allow omitting it.
- Slugs for Jobs are unique per tenant.
- A Candidate can have many Applications (across jobs and time).
- An AssessmentResult is typically attached to one Application, but may also be attached at Candidate level for evergreen profiles.

---

## Testing the Contract

- Contract tests live with the port (or in a `contracts/` package).
- Every adapter (including the default FatTalent Management) must pass the same suite:
  - Create/read/update roundtrips for Job, Candidate, Application
  - Search pagination and basic filters
  - Attach assessment and retrieve it by application
  - Tenant isolation (writes in tenant A must never be visible in tenant B)
- These tests are the primary proof that interchangeability works.

---

## Evolution

When a new field or capability is needed:

1. Add it to the Zod schema in `@fattalent/domain` (with migration notes).
2. Update the Port interface (with default/optional where possible).
3. Update the reference implementation (FatTalent Management).
4. Update or extend adapter implementations.
5. Update any affected playbooks in `agentx/`.

Never add a one-off field to a single adapter without going through the domain + port first.

---

## Related

- `fattalent.management.playbook.agentx.md` (the default SoR behavior and UI)
- `fattalent.platform.playbook.agentx.md` (the big rule)
- `bullhorn.management.adapter.agentx.md`
- `workday.management.adapter.agentx.md`
- `fattalent.listing.playbook.agentx.md` and assessment playbooks (the main callers)