---
agentx: fattalent-talent-domain
kind: domain-model-playbook
app: FatTalent
domain: Talent
bounded_context: TalentManagement
version: 1.0
systems_of_record:
  - FatTalent Mini Backend
  - Workday
  - Bullhorn
default_system_of_record: FatTalent Mini Backend
---

# FatTalent Talent Domain Model

> **How to read this playbook**
>
> - **Part I — Business Domain** — what the talent model *means*: concepts, relationships, product boundaries, visuals, and success criteria. For product owners, architects, and integrators.
> - **Part II — Technical Implementation** — how it is *built*: Zod schemas, port contract, adapter mappings, and code locations. For engineers and AI builders.

---

# Part I — Business Domain

## Mission

FatTalent provides one clean Talent domain model shared across three products:

| Product | Owns |
|---------|------|
| **Talent Listing** | Public job discovery, apply experience, assessment launch |
| **Talent Assessment** | AI-powered fit scoring (Geni) — runs assessment, produces result |
| **Talent Management** | Official talent records — jobs, candidates, applications, attached assessments |

The same domain model must work regardless of which **System of Record** stores the data:

- **FatTalent Mini Backend** (default)
- **Workday**
- **Bullhorn**

**Master rule:** FatTalent apps never call Workday or Bullhorn directly. They call **`TalentManagementPort`**. The configured adapter translates domain entities to the backing system.

---

## Bounded context

**TalentManagement** is the bounded context for everything related to hiring and talent records:

- Open roles and requisitions
- Candidates and workers
- Applications and pipeline status
- Assessment results attached to applications
- Organization / tenant configuration

Listing and Assessment are *consumers* of this context. They do not own persistence — Management (via the port) does.

---

## Core architecture

```text
FatTalent Listing
        ↓
FatTalent Assessment (Geni)
        ↓
TalentManagementPort          ← single integration boundary
        ↓
Configured System of Record
        ↓
FatTalent Mini Backend  |  Workday  |  Bullhorn
```

Each entity in the domain model can exist in multiple systems at once. A **Source Reference** tracks where a record originated and how it maps externally — so FatTalent stays the lingua franca while adapters sync to Workday or Bullhorn.

---

## Core concepts (business language)

### Organization

The hiring company / tenant. Owns branding, default system of record, and all jobs and talent records for that tenant.

### Job

An open role or requisition. Has a title, description, location, required skills, and lifecycle status (draft → open → closed → filled). Published jobs appear on Talent Listing.

### Talent Person

A person in the talent universe — may be a **candidate** (applying), **worker** (employed), **contact**, or **prospect**. Shared identity: name, contact info, location, skills.

### Candidate

A talent person actively in a hiring pipeline. Carries resume, stage, disposition, and recruiting-specific status.

### Worker

A talent person who is (or was) employed. Used for HCM scenarios and Workday integration — employee ID, hire/term dates, manager, org unit.

### Application

Links a **Candidate** to a **Job**. Tracks pipeline status from first apply through hire or rejection. One application per candidate–job pair.

### Assessment Result

An AI-generated fit evaluation for a candidate against a job: overall score, recommendation, matched/missing skills, evidence, gaps, and suggested interview questions. Attached to an application (and optionally linked to a Talent Profile).

### Talent Profile

A longitudinal view of a person's skills, interests, goals, strengths, and risks — often fed by assessments over time. Primarily relevant for worker/career development (Workday talent profile scenarios).

### Activity & Note

Audit trail and free-text annotations on jobs, candidates, applications, and assessments.

### Company & Contact

Client/employer-side entities (especially in Bullhorn staffing scenarios). A job may reference a hiring company.

---

## Subjects, resources, actions & permissions

Authorization in FatTalent follows a simple rule:

> **A Subject performs an Action on a Resource** — within a **Scope** (tenant, owned job, or own record).  
> That triple becomes a **Permission**. Roles are bundles of permissions.

This model aligns with **AuthZen / Topaz** governance (see platform playbook) and applies uniformly across Listing, Assessment, and Management — regardless of SoR.

### Subjects (who acts)

A **Subject** is an authenticated actor (human or system) operating inside a tenant.

| Subject | Business role | Typical context |
|---------|---------------|-----------------|
| **Anonymous** | Unauthenticated visitor | Public Listing — browse open jobs only |
| **Candidate** | Person applying for roles | Apply, view own application, run assessment on own apply |
| **Recruiter** | Talent acquisition specialist | Full recruiting pipeline — reqs, candidates, applications, assessments |
| **Hiring Manager** | Manager owning a hire decision | Review candidates and assessments for **their** open roles; advance / reject / hire |
| **Talent Admin** | Tenant administrator | All records, listing publish, org config, SoR settings, user/role assignment |
| **System** | Service account / integration | Geni attach, adapter sync, webhooks, batch jobs — no UI |

A single human user may hold **multiple subject roles** (e.g. Hiring Manager + Recruiter). The effective permission set is the **union** of all assigned roles, still constrained by scope.

### Resources (what is acted upon)

Resources map directly to domain aggregates and product surfaces:

| Resource | Domain entity / surface | Notes |
|----------|-------------------------|-------|
| `organization` | Organization | Tenant config, branding, default SoR |
| `job` | Job | Requisition / listing source record |
| `job_listing` | Public projection of Job | Read-only catalog & detail pages |
| `candidate` | Candidate | Person in hiring pipeline |
| `worker` | Worker | Employed person (HCM / Workday) |
| `application` | Application | Candidate ↔ Job pipeline record |
| `assessment` | AssessmentResult | Fit score attached to application |
| `talent_profile` | TalentProfile | Longitudinal skills & career data |
| `activity` | Activity | Audit log entries |
| `note` | Note | Recruiter/staff annotations |
| `company` | Company | Client / hiring company (staffing) |
| `contact` | Contact | Client contact (staffing) |

### Actions (verbs → permissions)

Actions are stable domain verbs. Each action on a resource becomes a permission string:

```text
talent.{resource}.{action}
```

| Action | Meaning | Example permission |
|--------|---------|-------------------|
| `view` | Read a single record | `talent.job.view` |
| `list` | Search / browse collection | `talent.job.list` |
| `create` | Create new record | `talent.candidate.create` |
| `update` | Modify existing record | `talent.application.update` |
| `delete` | Remove record | `talent.job.delete` |
| `publish` | Make job visible on Listing | `talent.job.publish` |
| `close` | Close req to new applicants | `talent.job.close` |
| `apply` | Submit application (Listing) | `talent.application.apply` |
| `assess` | Run Geni (in-memory, not persisted) | `talent.assessment.assess` |
| `attach` | Persist assessment to official record | `talent.assessment.attach` |
| `review` | Mark application reviewed | `talent.application.review` |
| `advance` | Move candidate forward in pipeline | `talent.application.advance` |
| `reject` | Reject candidate for role | `talent.application.reject` |
| `hire` | Mark hired | `talent.application.hire` |
| `annotate` | Add note or activity | `talent.note.create` |
| `configure` | Change tenant / SoR settings | `talent.organization.configure` |
| `sync` | Adapter / system write-back | `talent.application.sync` |

Port operations map to permissions (enforced at API boundary before calling `TalentManagementPort`):

| Port operation | Permission |
|----------------|------------|
| `jobs.search` (public open jobs) | `talent.job.list` |
| `jobs.create` | `talent.job.create` |
| `jobs.update` + status → open | `talent.job.update` + `talent.job.publish` |
| `candidates.create` (via apply) | `talent.application.apply` |
| `applications.create` | `talent.application.apply` |
| `applications.update` (advance/reject/hire) | `talent.application.advance` / `.reject` / `.hire` |
| `assessments.attach` | `talent.assessment.attach` |

### Scopes (where the action applies)

| Scope | Rule |
|-------|------|
| **Tenant** | Subject must belong to the same `tenantId` as the resource |
| **Owned job** | Hiring Manager actions limited to jobs where they are the assigned hiring manager |
| **Own record** | Candidate actions limited to their own applications and assessment results |
| **Public** | Anonymous may only `list`/`view` `job_listing` where `status = open` |

### Role → permission matrix

Default role bundles. Tenants may customize via AuthZen policy later.

| Permission | Anonymous | Candidate | Recruiter | Hiring Manager | Talent Admin | System |
|------------|:---------:|:---------:|:---------:|:--------------:|:------------:|:------:|
| `talent.job_listing.list` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `talent.job_listing.view` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `talent.application.apply` | | ✓ | | | | |
| `talent.application.view` (own) | | ✓ | | | | |
| `talent.assessment.assess` (own apply) | | ✓ | | | | |
| `talent.assessment.attach` (own apply) | | ✓ | ✓ | | ✓ | ✓ |
| `talent.job.create` | | | ✓ | | ✓ | |
| `talent.job.update` | | | ✓ | scoped | ✓ | |
| `talent.job.publish` | | | ✓ | scoped | ✓ | |
| `talent.job.close` | | | ✓ | scoped | ✓ | |
| `talent.candidate.list` | | | ✓ | scoped | ✓ | ✓ |
| `talent.candidate.view` | | | ✓ | scoped | ✓ | ✓ |
| `talent.application.list` | | | ✓ | scoped | ✓ | ✓ |
| `talent.application.review` | | | ✓ | scoped | ✓ | |
| `talent.application.advance` | | | ✓ | scoped | ✓ | |
| `talent.application.reject` | | | ✓ | scoped | ✓ | |
| `talent.application.hire` | | | ✓ | scoped | ✓ | |
| `talent.assessment.view` | | own | ✓ | scoped | ✓ | ✓ |
| `talent.note.create` | | | ✓ | scoped | ✓ | |
| `talent.organization.configure` | | | | | ✓ | |
| `talent.*.sync` | | | | | ✓ | ✓ |

**Scoped** = permitted only for resources linked to jobs the subject manages.

### Authorization visual

```mermaid
flowchart TB
  subgraph Subjects["Subjects"]
    ANON[Anonymous]
    CAND[Candidate]
    REC[Recruiter]
    HM[Hiring Manager]
    ADM[Talent Admin]
    SYS[System]
  end

  subgraph Actions["Actions"]
    V[view / list]
    W[create / update]
    P[publish / close]
    A[apply / assess / attach]
    D[advance / reject / hire]
    CFG[configure / sync]
  end

  subgraph Resources["Resources"]
    JL[job_listing]
    J[job]
    C[candidate]
    AP[application]
    AR[assessment]
    ORG[organization]
  end

  ANON --> V --> JL
  CAND --> A --> AP
  CAND --> A --> AR
  REC --> W --> J
  REC --> P --> J
  REC --> D --> AP
  REC --> V --> C
  HM --> V --> J
  HM --> D --> AP
  ADM --> CFG --> ORG
  ADM --> W --> J
  SYS --> A --> AR
  SYS --> CFG --> AP
```

### Permission decision flow

```mermaid
sequenceDiagram
  participant Client
  participant API as FatTalent API
  participant Auth as AuthZen / Policy
  participant Port as TalentManagementPort

  Client->>API: Request (subject, action, resource, scope)
  API->>Auth: Can subject perform talent.{resource}.{action} in scope?
  alt denied
    Auth-->>API: 403 Forbidden
    API-->>Client: 403 Forbidden
  else allowed
    Auth-->>API: allow
    API->>Port: port.{resource}.{operation}(...)
    Port-->>API: domain entity
    API-->>Client: 200 + entity
  end
```

---

### Entity relationships

How the main aggregates connect inside **TalentManagement**. Every persisted record can carry one or more **Source References** back to FatTalent, Workday, or Bullhorn (omitted on nodes for clarity).

```mermaid
erDiagram
  Organization ||--o{ Job : "publishes"
  Organization ||--o{ Candidate : "owns"
  Organization ||--o{ Worker : "employs"

  Job ||--o{ Application : "receives"
  Candidate ||--o{ Application : "submits"
  Application ||--o| AssessmentResult : "may have"

  Candidate ||--o{ AssessmentResult : "assessed as"
  Job ||--o{ AssessmentResult : "assessed against"

  TalentPerson ||--o| Candidate : "specialization"
  TalentPerson ||--o| Worker : "specialization"
  TalentPerson ||--o| TalentProfile : "profile for"

  Job }o--o| Company : "hiring company"
  Candidate ||--o{ Activity : "activity log"
  Job ||--o{ Activity : "activity log"
  Application ||--o{ Activity : "activity log"
  AssessmentResult ||--o{ Note : "notes"

  Organization {
    string name
    string tenant
    string defaultSystemOfRecord
  }

  Job {
    string title
    string listingSlug
    string status
    string description
    list requiredSkills
  }

  Candidate {
    string fullName
    string email
    string resume
    string stage
  }

  Worker {
    string employeeId
    string workerStatus
    date hireDate
  }

  Application {
    string status
    date appliedAt
  }

  AssessmentResult {
    number fitScore
    string recommendation
    list matchedSkills
    list gaps
  }

  TalentProfile {
    list skills
    list careerInterests
    list goals
  }
```

### Person hierarchy

One identity model; different specializations for recruiting vs. employment.

```mermaid
classDiagram
  direction TB

  class TalentPerson {
    identity and contact
    location
    skills
    cross-system sources
  }

  class Candidate {
    resume
    recruiting stage
    disposition
  }

  class Worker {
    employee record
    employment dates
    manager and org
  }

  class TalentProfile {
    skills depth
    career interests
    assessment history
  }

  TalentPerson <|-- Candidate : hiring pipeline
  TalentPerson <|-- Worker : HCM / Workday
  TalentPerson "1" --> "0..1" TalentProfile : develops over time
```

### Product flow (Listing → Assessment → Management)

The canonical customer journey. All three products read/write the **same domain entities** through the port.

```mermaid
flowchart LR
  subgraph Products["FatTalent Products"]
    L["Talent Listing"]
    A["Talent Assessment\n(Geni)"]
    M["Talent Management"]
  end

  subgraph Port["TalentManagementPort"]
    direction TB
    P["jobs · candidates · applications · assessments"]
  end

  subgraph Records["Official Records"]
    J[(Job)]
    C[(Candidate)]
    AP[(Application)]
    AR[(Assessment Result)]
  end

  subgraph SoR["System of Record — one configured"]
    FT["FatTalent Mini Backend"]
    WD["Workday"]
    BH["Bullhorn"]
  end

  L -->|"browse & apply"| Port
  A -->|"score fit"| Port
  M -->|"manage pipeline"| Port

  Port --> Records
  Port --> SoR

  C --- AP
  J --- AP
  AP -.-> AR
  C --- AR
  J --- AR
```

### Application lifecycle

Business states for a candidate's progress on a specific job.

```mermaid
stateDiagram-v2
  [*] --> submitted : candidate applies
  submitted --> assessment_completed : Geni result attached
  assessment_completed --> reviewed : recruiter review
  reviewed --> advanced : move forward
  reviewed --> rejected : not a fit
  advanced --> hired : offer accepted
  rejected --> [*]
  hired --> [*]
```

### Assessment recommendation scale

| Recommendation | Meaning |
|----------------|---------|
| **strong_match** | High confidence fit; advance with standard process |
| **possible_match** | Good potential; gaps are addressable |
| **weak_match** | Significant gaps; proceed with caution |
| **not_recommended** | Poor fit for stated requirements |

---

## Product ownership rules

| Rule | Detail |
|------|--------|
| Listing owns experience | Job pages, apply UX, widget embed, branding |
| Assessment owns AI runs | Geni produces `AssessmentResult`; does not own official records until attach |
| Management owns records | Candidates, applications, jobs, and attached assessments are authoritative via the port |
| One port, many backends | FatTalent Mini Backend, Workday, and Bullhorn are interchangeable implementations |
| No direct SoR calls | Apps, widgets, and APIs must not import Workday or Bullhorn SDKs |

---

## Domain events

Business-significant events emitted when records change (for integrations, analytics, and workflows):

| Event | When |
|-------|------|
| `talent.job.created` | New job/requisition created |
| `talent.job.published` | Job becomes visible on Listing |
| `talent.candidate.created` | New candidate record |
| `talent.application.created` | Application record created |
| `talent.application.submitted` | Candidate completes apply flow |
| `talent.assessment.requested` | Assessment widget/session started |
| `talent.assessment.completed` | Geni returns a result |
| `talent.assessment.attached` | Result persisted to official record |

---

## Done criteria (business outcomes)

- [ ] Talent Listing can publish and display open jobs
- [ ] Candidates can apply and launch Geni assessment from Listing
- [ ] Talent Assessment produces evidence-backed fit scores (never inventing experience)
- [ ] Talent Management stores candidates, applications, and attached assessments
- [ ] FatTalent Mini Backend works as the default system of record
- [ ] Workday can be configured as system of record without changing Listing or Assessment code
- [ ] Bullhorn can be configured as system of record without changing Listing or Assessment code
- [ ] No product code calls Workday or Bullhorn directly
- [ ] Every management and internal API route enforces subject + action + resource permissions before calling the port

---

<br/>

# Part II — Technical Implementation

> Code paths, schemas, and adapter mappings. **Part I is the source of truth for meaning; Part II is the source of truth for shapes.**

## Implementation map

| Concern | Package / location |
|---------|-------------------|
| Zod schemas & types | `packages/domain/src/schemas.ts` |
| Port interface | `packages/core-ports/src/talent-management.port.ts` |
| Port factory (`TALENT_SOR`) | `packages/core-ports/src/create-port.ts` |
| FatTalent Mini Backend (default SoR) | `packages/management/` |
| Workday adapter | `packages/adapter-workday/` |
| API domain boundary (validation) | `apps/api/src/domain-boundary.ts` |
| Contract tests | `packages/core-ports/src/contract.integration.test.ts` |
| Authorization (planned) | AuthZen policy + `packages/domain` permission types |

**Configure system of record:**

```bash
TALENT_SOR=fattalent   # default
TALENT_SOR=workday     # Workday adapter
```

---

## Authorization schemas (Zod)

Canonical permission vocabulary. Enforced at the API boundary; policy evaluation delegated to AuthZen when wired.

### Subject, resource, action

```ts
export const SubjectRole = z.enum([
  "anonymous",
  "candidate",
  "recruiter",
  "hiring_manager",
  "talent_admin",
  "system",
])
export type SubjectRole = z.infer<typeof SubjectRole>

export const TalentResource = z.enum([
  "organization",
  "job",
  "job_listing",
  "candidate",
  "worker",
  "application",
  "assessment",
  "talent_profile",
  "activity",
  "note",
  "company",
  "contact",
])
export type TalentResource = z.infer<typeof TalentResource>

export const TalentAction = z.enum([
  "view",
  "list",
  "create",
  "update",
  "delete",
  "publish",
  "close",
  "apply",
  "assess",
  "attach",
  "review",
  "advance",
  "reject",
  "hire",
  "annotate",
  "configure",
  "sync",
])
export type TalentAction = z.infer<typeof TalentAction>

/** Permission string: talent.{resource}.{action} */
export const PermissionSchema = z.string().regex(
  /^talent\.(organization|job|job_listing|candidate|worker|application|assessment|talent_profile|activity|note|company|contact)\.(view|list|create|update|delete|publish|close|apply|assess|attach|review|advance|reject|hire|annotate|configure|sync)$/
)
export type Permission = z.infer<typeof PermissionSchema>

export function toPermission(resource: TalentResource, action: TalentAction): Permission {
  return `talent.${resource}.${action}` as Permission
}
```

### Subject context (request identity)

```ts
export const SubjectContextSchema = z.object({
  subjectId: z.string(),
  tenantId: z.string(),
  roles: z.array(SubjectRole).min(1),
  /** When hiring_manager — job IDs this subject may act on */
  managedJobIds: z.array(z.string()).default([]),
  /** When candidate — own candidate record id */
  candidateId: z.string().optional(),
})
export type SubjectContext = z.infer<typeof SubjectContextSchema>
```

### Authorization check (port boundary)

```ts
export const AuthorizationRequestSchema = z.object({
  subject: SubjectContextSchema,
  resource: TalentResource,
  action: TalentAction,
  /** Target record id, if checking row-level scope */
  resourceId: z.string().optional(),
})
export type AuthorizationRequest = z.infer<typeof AuthorizationRequestSchema>

export interface TalentAuthorizationPort {
  /** Returns true if subject may perform action on resource in scope */
  can(request: AuthorizationRequest): Promise<boolean>
}
```

### Default role → permission bundles

```ts
export const ROLE_PERMISSIONS: Record<SubjectRole, Permission[]> = {
  anonymous: [
    toPermission("job_listing", "list"),
    toPermission("job_listing", "view"),
  ],
  candidate: [
    toPermission("job_listing", "list"),
    toPermission("job_listing", "view"),
    toPermission("application", "apply"),
    toPermission("application", "view"),
    toPermission("assessment", "assess"),
    toPermission("assessment", "attach"),
  ],
  recruiter: [
    toPermission("job", "create"),
    toPermission("job", "update"),
    toPermission("job", "publish"),
    toPermission("job", "close"),
    toPermission("job", "list"),
    toPermission("job", "view"),
    toPermission("candidate", "list"),
    toPermission("candidate", "view"),
    toPermission("application", "list"),
    toPermission("application", "view"),
    toPermission("application", "review"),
    toPermission("application", "advance"),
    toPermission("application", "reject"),
    toPermission("application", "hire"),
    toPermission("assessment", "view"),
    toPermission("assessment", "attach"),
    toPermission("note", "create"),
  ],
  hiring_manager: [
    toPermission("job", "view"),
    toPermission("job", "update"),      // scoped to managedJobIds
    toPermission("job", "publish"),     // scoped
    toPermission("job", "close"),       // scoped
    toPermission("application", "view"), // scoped
    toPermission("application", "review"), // scoped
    toPermission("application", "advance"), // scoped
    toPermission("application", "reject"),  // scoped
    toPermission("application", "hire"),    // scoped
    toPermission("assessment", "view"),     // scoped
    toPermission("note", "create"),         // scoped
  ],
  talent_admin: [
    // all talent.* permissions within tenant — evaluated as wildcard policy
  ],
  system: [
    toPermission("assessment", "attach"),
    toPermission("application", "sync"),
    toPermission("candidate", "create"),
    toPermission("application", "create"),
  ],
}
```

Row-level scope (`managedJobIds`, `candidateId`) is applied **after** role bundle lookup and before the port is invoked.

---

## Source Reference

Cross-system identity on every persisted entity.

```ts
export const SourceRefSchema = z.object({
  sourceSystem: z.enum(["fattalent", "workday", "bullhorn"]),
  sourceEntity: z.string(),
  sourceId: z.string()
})
```

---

## Entity schemas (Zod)

### Talent Person

```ts
export const TalentPersonSchema = z.object({
  id: z.string(),
  sources: z.array(SourceRefSchema).default([]),
  fullName: z.string(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  type: z.enum(["candidate", "worker", "contact", "prospect"]).default("candidate"),
  title: z.string().optional(),
  status: z.string().optional(),
  location: z.object({
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    remote: z.boolean().optional()
  }).optional(),
  skills: z.array(z.string()).default([])
})
```

### Candidate

```ts
export const CandidateSchema = TalentPersonSchema.extend({
  type: z.literal("candidate"),
  candidateStatus: z.string().optional(),
  stage: z.string().optional(),
  disposition: z.string().optional(),
  resumeText: z.string().optional(),
  resumeFileUrl: z.string().optional(),
  linkedinUrl: z.string().optional(),
  yearsExperience: z.number().optional()
})
```

### Worker

```ts
export const WorkerSchema = TalentPersonSchema.extend({
  type: z.literal("worker"),
  employeeId: z.string().optional(),
  workerStatus: z.enum(["active", "inactive", "terminated", "leave", "unknown"]).default("unknown"),
  employment: z.object({
    hireDate: z.string().optional(),
    terminationDate: z.string().optional(),
    workerType: z.string().optional(),
    timeType: z.string().optional()
  }).optional(),
  manager: z.object({
    id: z.string(),
    name: z.string()
  }).optional(),
  organization: z.object({
    id: z.string(),
    name: z.string()
  }).optional()
})
```

### Job

```ts
export const JobSchema = z.object({
  id: z.string(),
  listingSlug: z.string().optional(),
  descriptionHtml: z.string().optional(),
  sources: z.array(SourceRefSchema).default([]),
  title: z.string(),
  status: z.enum(["draft", "published", "open", "closed", "filled", "on_hold"]).default("open"),
  company: z.object({
    id: z.string().optional(),
    name: z.string()
  }).optional(),
  location: z.object({
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    remote: z.boolean().default(false)
  }).optional(),
  employmentType: z.enum([
    "full_time",
    "contract",
    "contract_to_hire",
    "part_time",
    "temporary"
  ]).optional(),
  description: z.string(),
  responsibilities: z.array(z.string()).default([]),
  requiredSkills: z.array(z.string()).default([]),
  niceToHaveSkills: z.array(z.string()).default([]),
  minYearsExperience: z.number().optional(),
  assessmentEnabled: z.boolean().default(true)
})
```

### Application

```ts
export const ApplicationSchema = z.object({
  id: z.string(),
  sources: z.array(SourceRefSchema).default([]),
  candidateId: z.string(),
  jobId: z.string(),
  status: z.enum([
    "submitted",
    "assessment_completed",
    "reviewed",
    "advanced",
    "rejected",
    "hired"
  ]).default("submitted"),
  stage: z.string().optional(),
  sourceUrl: z.string().optional(),
  sourceWidget: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string()
})
```

### Assessment Result

```ts
export const AssessmentResultSchema = z.object({
  id: z.string(),
  sources: z.array(SourceRefSchema).default([]),
  candidateId: z.string(),
  applicationId: z.string().optional(),
  jobId: z.string(),
  overallFitScore: z.number().min(0).max(100),
  recommendation: z.enum([
    "strong_match",
    "possible_match",
    "weak_match",
    "not_recommended"
  ]),
  summary: z.string(),
  matchedSkills: z.array(z.string()).default([]),
  missingSkills: z.array(z.string()).default([]),
  evidence: z.array(z.object({
    skill: z.string(),
    source: z.enum(["resume", "profile", "application", "job", "assessment"]),
    evidence: z.string()
  })).default([]),
  gaps: z.array(z.object({
    area: z.string(),
    explanation: z.string(),
    suggestedQuestion: z.string().optional()
  })).default([]),
  interviewQuestions: z.array(z.string()).default([]),
  createdAt: z.string()
})
```

### Talent Profile

```ts
export const TalentProfileSchema = z.object({
  id: z.string(),
  personId: z.string(),
  skills: z.array(z.object({
    name: z.string(),
    level: z.enum(["beginner", "intermediate", "advanced", "expert"]).optional(),
    years: z.number().optional(),
    source: z.string().optional()
  })).default([]),
  careerInterests: z.array(z.string()).default([]),
  goals: z.array(z.string()).default([]),
  strengths: z.array(z.string()).default([]),
  risks: z.array(z.string()).default([]),
  latestAssessmentId: z.string().optional()
})
```

---

## Talent Management Port

All FatTalent apps call this interface. Implemented by each SoR adapter.

```ts
export interface TalentManagementPort {
  readonly systemOfRecord: "fattalent" | "workday" | "bullhorn"

  organization: {
    get(tenantId: string): Promise<Organization | null>
  }

  jobs: {
    get(idOrSlug: string, tenantId: string): Promise<Job>
    search(criteria: JobSearchCriteria): Promise<Job[]>
    create(input: JobCreateInput): Promise<Job>
    update(id: string, tenantId: string, patch: JobPatch): Promise<Job>
  }

  candidates: {
    get(id: string, tenantId: string): Promise<Candidate>
    search(criteria: CandidateSearchCriteria): Promise<Candidate[]>
    create(input: CandidateCreateInput): Promise<Candidate>
    update(id: string, tenantId: string, patch: CandidatePatch): Promise<Candidate>
  }

  applications: {
    create(input: ApplicationCreateInput): Promise<Application>
    update(id: string, tenantId: string, patch: ApplicationPatch): Promise<Application>
    get(id: string, tenantId: string): Promise<Application>
    list(tenantId: string, jobId?: string): Promise<Application[]>
  }

  assessments: {
    attach(input: AssessmentResult): Promise<AssessmentResult>
    get(id: string, tenantId: string): Promise<AssessmentResult>
    getForApplication(applicationId: string, tenantId: string): Promise<AssessmentResult | null>
    getForCandidate(candidateId: string, tenantId: string): Promise<AssessmentResult[]>
    list(tenantId: string, applicationId?: string): Promise<AssessmentResult[]>
  }
}
```

---

## System mapping (adapter translation)

### FatTalent Mini Backend

| Domain entity | Storage |
|---------------|---------|
| Job | `fattalent_jobs` |
| Candidate | `fattalent_candidates` |
| Application | `fattalent_applications` |
| AssessmentResult | `fattalent_assessment_results` |

### Workday

| Domain entity | Workday entity |
|---------------|----------------|
| Job | Job Requisition / Position |
| Candidate | Candidate / Prospect |
| Worker | Worker |
| Application | Candidate Application |
| AssessmentResult | Assessment Attachment / Custom Object / Business Process Comment |
| TalentProfile | Worker Talent Profile / Skills / Career Profile |
| Organization | Supervisory Organization |

### Bullhorn

| Domain entity | Bullhorn entity |
|---------------|-----------------|
| Job | JobOrder |
| Candidate | Candidate |
| Application | JobSubmission |
| AssessmentResult | Note / Custom Entity / Attachment |
| Placement | Placement |
| Company | ClientCorporation |
| Contact | ClientContact |

---

## API boundary notes

The HTTP API (`apps/api`) is a product adapter on top of the port — not a 1:1 REST mirror:

| Endpoint style | Examples |
|----------------|----------|
| Workflow | `POST /api/v1/public/apply`, `POST /api/v1/assess`, `POST /api/v1/assessments/attach` |
| Resource (port-aligned) | `GET/POST/PATCH /api/v1/management/jobs`, `GET /api/v1/management/candidates` |

All request bodies are validated through `@fattalent/domain` Zod schemas in `domain-boundary.ts`. Legacy field aliases (`slug` → `listingSlug`, `tenant` → `tenantId`) are normalized at the API edge.

---

## Related

- `fattalent.management.domain.agentx.md` — prior port spec; superseded by this document for canonical shapes
- `workday.management.adapter.agentx.md`
- `bullhorn.management.adapter.agentx.md`
- `fattalent.platform.playbook.agentx.md`
