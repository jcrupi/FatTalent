# Workday Management Adapter

**Document ID:** `workday.management.adapter.agentx.md`  
**Audience:** Integration builders, adapter maintainers, architects verifying port fidelity  
**Implements:** `TalentManagementPort` (see `fattalent.management.domain.agentx.md`)  
**System of Record:** Workday (HCM / Recruiting)  
**Sync Strategy:** read: true, write: configurable  
**Last updated:** 2026-06-16

---

## Purpose

Enable tenants whose system of record is Workday to use the full FatTalent product suite (Listing, Assessment, Widget) with no changes to those products.

Workday is often more "HRIS-first" than pure ATS, so the adapter may need to bridge Recruiting + HCM entities. The port abstraction hides this complexity.

---

## Implementation Contract

Same as Bullhorn: must implement `TalentManagementPort` exactly, returning and accepting only canonical `@fattalent/domain` types.

```ts
export class WorkdayTalentManagementAdapter implements TalentManagementPort { ... }
```

Instantiation is tenant-scoped with the appropriate Workday auth material (OAuth, ISU credentials, etc.).

---

## Entity Mappings (Workday ↔ Canonical)

| Canonical (FatTalent Domain) | Workday Entity                  | Notes |
|------------------------------|---------------------------------|-------|
| `Job`                        | `JobRequisition` (Recruiting)   | Title, job posting, location, worker type, etc. Status mapping (Open, Closed, etc.). `slug` may be derived from posting title + id or maintained as an external reference. |
| `Candidate`                  | `Candidate` (or `JobApplicant` / `PreHire` in some models) | Contact info, resume attachments. Workday often separates Candidate from the Applicant instance tied to a specific requisition. |
| `Application`                | `CandidateApplication` or `JobApplication` | The association between Candidate and Requisition, including current stage/status in the recruiting pipeline. |
| `AssessmentResult`           | `TalentAssessmentAttachment` or `WorkerDocument` / Note on the Candidate / Application | Workday has Talent Assessment objects in some modules; otherwise fall back to attachments or rich text on the candidate profile / application. The adapter should store the full structured result JSON where possible (e.g. as a document or JSON custom field) so evidence is not lost. |

Workday's data model is more normalized and sometimes more verbose than Bullhorn's. The adapter is responsible for the necessary joins/lookups to produce clean canonical projections.

---

## Sync Strategy

| Direction | Default | Notes |
|-----------|---------|-------|
| **Read**  | true    | Jobs (requisitions that are posted), Candidates/Applicants, Applications. Often read via Workday Recruiting APIs or Reports-as-a-Service (RaaS) for complex views. |
| **Write** | configurable | Many Workday tenants are strict about writes originating in Workday itself (or via their integration cloud). Common safe starting mode: `assessments_only` — write Geni results as attachments or assessment records on the Candidate/Application, without creating new requisitions or candidates from FatTalent flows. Full write mode is possible but requires careful mapping and often customer-specific approval workflows. |

**Pull vs Push:**
- Read paths can be on-demand (adapter translates at request time) or cached/mirrored locally for performance and resilience.
- For assessment write-back, a push (immediate) + reconciliation queue is typical.

---

## Authentication & Tenant Config

Workday integrations commonly use:
- OAuth 2.0 (JWT Bearer or Authorization Code)
- Integration System User (ISU) with x.509 or username/password + WSDL/REST permissions
- Workday Web Services (WWS) + REST Recruiting APIs

Tenant config example (conceptual):

```json
{
  "tenant": "acme-corp",
  "systemOfRecord": "workday",
  "workday": {
    "baseUrl": "https://wd2-impl-services1.workday.com/...",
    "tenantName": "acme_prod",
    "clientId": "...",
    "writeMode": "assessments_only",
    "assessmentAttachmentType": "Talent_Assessment"
  }
}
```

Credentials and tokens are resolved securely at adapter construction time for the given tenant.

---

## Special Considerations for Workday

- **Recruiting vs HCM separation:** Some fields (e.g. supervisory org, job profile) live in HCM. The adapter may need to read from multiple domains.
- **Staging environments:** Workday implementations often have complex tenant topologies (impl, prod, preview). The adapter config must be explicit about which tenant/environment it targets.
- **Rate limits & bulk:** Workday APIs can be chatty; prefer efficient queries and respect throttling.
- **Audit & compliance:** Workday customers are often highly regulated. Assessment attachment writes should be clearly labeled and should not mutate core HR status without explicit configuration.
- **Internationalization:** Job descriptions, requirements, and candidate data may be multi-language. The adapter should preserve locale information where the canonical model supports it (or pass through in a `metadata` bag).

---

## Error Handling & Resilience

- Workday outages or maintenance windows are common in large enterprises. The adapter should degrade gracefully (cached reads, queued writes for assessments) so that candidate-facing Listing and Assessment flows are not impacted.
- Assessment results are high-value; if the primary write to Workday fails, store locally and retry with exponential backoff + alerting. The candidate should still see their immediate result.
- All operations must be logged with correlation ids for customer support and compliance audits.

---

## Testing & Contract Verification

- Must pass the shared `TalentManagementPort` contract tests.
- Workday-specific tests (sandbox or recorded) should cover:
  - Requisition → Job projection fidelity for a realistic healthcare / enterprise role
  - Candidate + Application creation or lookup flows
  - Assessment attachment as a document/attachment that can be retrieved with full evidence JSON
  - Multi-tenant isolation across different Workday tenants/ISUs
- Use the demo "Healthcare Cloud Architect" job in a Workday Recruiting sandbox for the vertical slice.

---

## Non-Negotiables

1. **Same port, different reality.** The adapter may do more work (joins, multiple API calls, complex status mapping) than the Bullhorn or FatTalent implementations — that is expected and hidden from callers.
2. **Write discipline.** Default to the least-privilege write mode the customer will accept. Never assume "we can just create requisitions in Workday."
3. **Evidence preservation.** Structured assessment results (with evidence, gaps, interview questions) must round-trip losslessly through whatever attachment mechanism Workday provides for this tenant.
4. **No leakage into products.** Listing and Assessment still only know the port. If a Workday-specific concept leaks into the canonical model, the domain + port design has failed and must be corrected.

---

## Related

- `fattalent.management.domain.agentx.md`
- `fattalent.management.playbook.agentx.md`
- `bullhorn.management.adapter.agentx.md`
- `fattalent.platform.playbook.agentx.md` (the rule that makes all of this possible)