# Geni Assessment Widget (FatTalent)

**Document ID:** `fattalent.assessment.widget.agentx.md`  
**Audience:** Frontend engineers, embed customers, widget host implementers  
**Component:** `talent-assessment` (Geni-powered)  
**Hosted at:** CDN (e.g. `https://cdn.geni.ai/talent-assessment.js` or `cdn.fattalent.ai`)  
**Last updated:** 2026-06-16

---

## Mission

Provide a **customer-hosted**, zero-install assessment experience that still creates real records and produces durable, attachable results in the customer's chosen system of record (FatTalent Management, Bullhorn, or Workday).

The widget makes the power of the Geni Assessment Service available on any career site, job board, or internal portal without forcing a redirect or full page replacement.

---

## Embed Contract (HTML)

```html
<div
  data-geni="talent-assessment"
  data-tenant="acme-health"
  data-job-id="JOB-123"
  data-candidate-email="alex@example.com"
  data-mode="inline"          <!-- inline | modal | fullpage -->
  data-theme="light"          <!-- light | dark | auto (from customer page) -->
></div>

<script src="https://cdn.geni.ai/talent-assessment.js" async></script>
```

Attributes (all optional except the identifying ones):

| Attribute            | Required | Purpose |
|----------------------|----------|---------|
| `data-tenant`        | Yes      | Scopes the job, branding, and SoR choice |
| `data-job-id`        | Yes*     | The requisition to assess against (*or slug) |
| `data-job-slug`      | Yes*     | Alternative to id |
| `data-candidate-id`  | No       | If the candidate already exists in the SoR |
| `data-candidate-email` | No     | Pre-fill / identify guest candidate |
| `data-application-id`| No       | Link result to a specific application on completion |
| `data-mode`          | No       | Rendering style |
| `data-on-complete`   | No       | Optional callback name on host window for post-assessment hooks |
| `data-resume-url`    | No       | Pre-supply a resume (future; auth considerations) |

The script discovers all `data-geni="talent-assessment"` nodes on load (or mutation) and hydrates them.

---

## Widget Flow (User Experience)

1. **Load Job** — Widget fetches public job projection (title, company, key requirements) via tenant-aware public API. Branding (logo, colors) is applied.
2. **Upload Resume** — Candidate drops or selects PDF/DOCX (or pastes text in v1). Client-side validation + progress.
3. **Run Assessment** — "Start Assessment" triggers call to Geni Assessment Service (via platform API, authenticated by a short-lived assessment token or public intake path with tenant + job scoping).
4. **Display Result** — Immediately shows the canonical assessment output:
   - Large overallFitScore + recommendation band
   - Matched / missing skills chips
   - Gaps with mitigations
   - Evidence excerpts (collapsible)
   - Generated interview questions (copyable)
5. **Save Result** (optional but recommended) — "Save to my application" or automatic if `data-application-id` or `data-candidate-id` was provided. This calls through the port (`assessment.attach`) so the result lives in whatever SoR the tenant has configured.
6. **Next Steps** — Thank you + what happens next (timeline, recruiter contact, similar roles). Configurable per tenant.

The entire flow should feel lightweight (under 60–90 seconds for a focused candidate who has their resume ready).

---

## Data & Privacy

- Resume text is sent to the assessment engine for evaluation only. It is **not** persisted by the widget itself except as part of the resulting `AssessmentResult.evidence` and the attached result in the SoR.
- If a `candidate-id` or `application-id` is known, the result is attached to that record.
- If not, the widget may create a lightweight Candidate + Application on "Save" (via the public intake APIs that ultimately use the port). This is the same path the hosted Listing uses.
- All calls are tenant-scoped. The widget host page cannot influence results for another tenant.

---

## Technical Implementation Notes (BREEZ)

- The widget bundle is a small React app (or Preact/Solid for size) compiled to a single script + CSS.
- It communicates with the platform via Eden-typed (or OpenAPI) endpoints under `/public/assessment/*` or a dedicated widget API namespace. These endpoints are intentionally limited:
  - Fetch job (public projection)
  - Submit resume + run assessment (returns the canonical result shape immediately)
  - Save/attach result (requires a one-time or short-lived capability token bound to the tenant+job)
- The widget **never** talks directly to an SoR. It only ever calls platform surfaces that themselves use the `TalentManagementPort`.
- Styling is isolated (shadow DOM or strong scoping) so it does not fight the host page's CSS.
- The bundle must be cacheable and versioned (e.g. `talent-assessment.v1.3.js`). Breaking changes bump major and keep old versions alive for a deprecation window.

---

## Events & Callbacks

On completion the widget can:

- Emit a custom DOM event: `geni-assessment-complete` with `detail: { result: AssessmentResultShape, tenant, jobId, ... }`
- Call a global function if `data-on-complete="onGeniAssessmentComplete"` is set (host page defines `window.onGeniAssessmentComplete`).
- If the result was saved, the `assessment.completed` platform event is also published (server side).

Host pages can use these to:
- Hide the widget and show their own "thanks" panel
- Refresh an embedded application status
- Fire analytics pixels

---

## Demo / Standalone Usage

For the FatTalent three-card demo and internal testing, the widget can be mounted in a full-page mode or inside the "Talent Assessment" card surface. It should be possible to run it with only the default FatTalent Management (no external ATS).

Example standalone test page (for development):

```html
<!doctype html>
<html>
<body>
  <div data-geni="talent-assessment"
       data-tenant="demo"
       data-job-slug="healthcare-cloud-architect"
       data-mode="fullpage"></div>
  <script src="/dist/talent-assessment.js"></script>
</body>
</html>
```

---

## Non-Negotiables

1. **Result shape is canonical.** The widget must return/emit exactly the same `AssessmentResult` shape defined in `fattalent.management.domain.agentx.md` and produced by `geni.assessment.service.agentx.md`.
2. **Persistence goes through the port.** Even guest flows that create Candidate/Application on save must do so via documented public APIs that use the port.
3. **No SoR awareness.** The widget and its host code do not know or care whether the tenant is on FatTalent Management, Bullhorn, or Workday.
4. **Branding is resolved server-side.** The widget fetches tenant + job branding; it does not hard-code anything.
5. **Security token hygiene.** Public assessment launch must not allow cross-tenant or cross-job result attachment. Capability tokens or signed contexts are required for save paths.

---

## Related

- `geni.assessment.service.agentx.md` — The brain behind the widget
- `fattalent.assessment.playbook.agentx.md`
- `fattalent.listing.playbook.agentx.md` — The widget is often launched from Listing flows
- `fattalent.management.domain.agentx.md` — Result schema and port (attach)
- `fattalent.platform.playbook.agentx.md` — Architectural interchangeability rule