# FatTalent Listing Playbook

**Document ID:** `fattalent.listing.playbook.agentx.md`  
**Audience:** AI builders implementing job sites, application flows, and assessment launch surfaces  
**Product:** FatTalent Talent Listing  
**agentx:** fattalent-listing  
**Depends on:** `fattalent.management.domain.agentx.md` (TalentManagementPort), `fattalent.assessment.playbook.agentx.md`  
**Publishes:** `application.submitted`, `candidate.created`  
**Last updated:** 2026-06-16

---

## Mission

Publish jobs. Capture applications. Launch assessments.

Talent Listing is the **front door** for candidates. It must feel fast, branded, mobile-friendly, and completely agnostic to whether the jobs and applications live in FatTalent Management, Bullhorn, or Workday.

---

## Owns

| Entity / Surface     | Responsibility |
|----------------------|----------------|
| `JobListing`         | The catalog of open roles for a tenant, with search/filter |
| `PublicJobPage`      | Beautiful, SEO-friendly, branded detail page per job (slug) |
| `ApplicationIntake`  | Resume upload + form capture; triggers assessment launch option |
| `CompanyBranding`    | Per-tenant logo, colors, copy, career page theming |

---

## Routes (Public + Tenant Scoped)

- `GET /talent/:tenant/jobs` — Listing index (searchable)
- `GET /talent/:tenant/jobs/:slug` — Public job detail + apply
- `POST /talent/:tenant/jobs/:slug/apply` — Submit application (multipart or JSON with resume)
- `GET /talent/:tenant/embed/jobs` — Embedded listing mode (iframe-friendly or script)
- Widget entry points (see `fattalent.assessment.widget.agentx.md` for assessment launch)

Additional internal (authenticated) routes for recruiters:
- `POST /internal/listing/jobs` (proxies to management port)
- `PUT /internal/listing/jobs/:id`

All public routes are **read-only** against the SoR except for application submission (which creates Candidate + Application through the port).

---

## Features

| Feature              | Default | Notes |
|----------------------|---------|-------|
| `hosted_listing`     | true    | Full career site at `/talent/:tenant/...` |
| `embedded_listing`   | true    | Script/iframe embed for customer sites |
| `widget_mode`        | true    | Lightweight components for 3rd-party pages |
| `apply_with_assessment` | true | After submit, offer immediate Geni assessment |
| `branded_subdomain`  | configurable | e.g. careers.acme-health.com (via tenant config) |

Listing **never** renders management-only fields (e.g. internal notes, private candidate lists). It projects a clean public view.

---

## Data It Needs (via TalentManagementPort)

It calls the port (never a concrete implementation):

```ts
interface TalentManagementPort {
  jobs(): Promise<Job[]>
  job(slugOrId: string): Promise<Job | null>
  // ... (full contract in domain playbook)
}
```

On apply it calls:
- `candidates().create(...)`
- `applications().create(...)`

After successful create, it **publishes** events (see below). It may then redirect/offer the assessment flow.

---

## Events

**Publishes:**

- `application.submitted`
  - Payload (minimum): `{ tenant, jobId, applicationId, candidateId, source: 'hosted' | 'embedded' | 'widget' }`
- `candidate.created`
  - Payload (minimum): `{ tenant, candidateId, jobId?, source }`

Consumers (future): Assessment launcher, notification services, adapter sync queues, analytics.

**Subscribes (optional for v1):**
- None required for core listing behavior. Future: job sync notifications from adapters.

---

## UI/UX Requirements (BREEZ Implementation)

- React components in `@fattalent/ui-components` or `apps/ui`.
- Mobile-first, accessible (WCAG 2.1 AA target).
- Fast initial load — use Eden client for type-safe data fetching where possible.
- Resume upload supports PDF + DOCX (parse on server or via assessment engine later).
- "Apply and assess" is the primary happy path: submit → create records via port → launch assessment widget or deep link.
- Company branding is resolved early (tenant middleware or config service) and injected into all listing pages.

**SEO:**
- Server-rendered or hybrid static for `/jobs` and `/jobs/:slug` (Elysia can serve or use static generation step).
- Structured data (JobPosting schema) recommended.

---

## Integration with Assessment

After application:
1. Listing creates Candidate + Application through the **port**.
2. It then offers to launch assessment (either embedded widget or hosted assessment page).
3. Assessment flow receives `jobId` + `candidateId` (or resume directly for guest flow).
4. On `assessment.completed`, Assessment product attaches result via port (`assessment.attach`).

Listing does **not** call Geni directly; it orchestrates the handoff. This preserves interchangeability.

---

## Widget & Embed Modes

See `fattalent.assessment.widget.agentx.md` for the assessment widget contract.

For listing embed:
- Provide a small script: `<script src="https://cdn.fattalent.ai/listing.js" data-tenant="acme" data-mode="embedded"></script>`
- Or iframe with query params for filtering.
- All embedded surfaces still create real Candidate/Application records through the port (no "demo mode" data loss).

---

## Non-Negotiables for Builders

1. **Zero knowledge of concrete SoR.** Import only `TalentManagementPort` and domain types.
2. **Every apply creates durable records.** Even in widget/embedded mode. No fire-and-forget.
3. **Events are the integration seam.** Do not call Assessment product internals directly; publish events or use documented handoff APIs.
4. **Branding is tenant data.** Resolve per request; never hard-code logos or colors.
5. **Public surface is read + limited write (applications only).** No management mutations from public routes.

---

## Example Public Job Page Data Shape (Projected)

```json
{
  "job": {
    "id": "job_123",
    "slug": "healthcare-cloud-architect",
    "title": "Healthcare Cloud Architect",
    "location": "Remote / US",
    "employmentType": "FULL_TIME",
    "descriptionHtml": "...",
    "requirements": ["AWS", "HIPAA", "Terraform"],
    "company": { "name": "Acme Health", "logoUrl": "..." }
  },
  "tenant": "acme-health",
  "assessmentEnabled": true
}
```

The shape comes from the port's `Job` projection + tenant config. Never leak internal SoR IDs or fields.

---

## Related

- `fattalent.platform.playbook.agentx.md` (build plan, architecture rule)
- `fattalent.assessment.playbook.agentx.md`
- `fattalent.management.domain.agentx.md`
- `fattalent.assessment.widget.agentx.md`
- `geni.assessment.service.agentx.md` (for the assessment that Listing launches)