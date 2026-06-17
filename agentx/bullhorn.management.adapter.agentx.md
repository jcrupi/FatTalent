# Bullhorn Management Adapter

**Document ID:** `bullhorn.management.adapter.agentx.md`  
**Audience:** Integration builders, adapter maintainers, architects verifying port fidelity  
**Implements:** `TalentManagementPort` (see `fattalent.management.domain.agentx.md`)  
**System of Record:** Bullhorn  
**Sync Strategy:** read: true, write: configurable  
**Last updated:** 2026-06-16

---

## Purpose

Provide a **drop-in replacement** for FatTalent Management when a customer’s source of truth is Bullhorn.

From the perspective of Talent Listing, Talent Assessment, the widget, and any future AI agents, switching a tenant from "fattalent" to "bullhorn" must require **zero code changes** in those products. Only configuration and the adapter implementation change.

---

## Implementation Contract

The adapter **must** export a class or factory that satisfies `TalentManagementPort` exactly (same method signatures, same input/output types from `@fattalent/domain` and `@fattalent/core-ports`).

```ts
// packages/adapters-bullhorn/src/bullhorn.adapter.ts
export class BullhornTalentManagementAdapter implements TalentManagementPort {
  // jobs(), job(), createJob(), ...
  // candidates(), ...
  // applications(), ...
  // assessments(), attachAssessment(), ...
}
```

All public methods return (or throw) using the **canonical domain shapes**, never raw Bullhorn payloads.

---

## Entity Mappings (Bullhorn ↔ Canonical)

| Canonical (FatTalent Domain) | Bullhorn Entity     | Notes / Special Handling |
|------------------------------|---------------------|--------------------------|
| `Job`                        | `JobOrder`          | Map title, description, location, status, clientContact, etc. `slug` may be derived or stored as a custom field / Bullhorn `externalId` pattern. |
| `Candidate`                  | `Candidate`         | Core fields + `resume` text extraction if available. `source` / `externalId` = Bullhorn id. |
| `Application`                | `JobSubmission`     | The submission record linking a Candidate to a JobOrder. Status/stage mapping required (Bullhorn uses its own pipeline states). |
| `AssessmentResult`           | `Note` (on Candidate or Submission) or custom object | Store the full JSON result + a human summary. Use a consistent subject/prefix so it is recognizable (e.g. "[Geni Assessment] 86% strong_match"). For richer attachment, a custom Bullhorn entity or file attachment may be used if the customer's Bullhorn supports it. |

**Lossy but safe projection is preferred.** If Bullhorn has no perfect analog for a field (e.g. `gaps[]`), it lives in the Note/Attachment body as structured JSON and is re-hydrated on read.

---

## Sync Strategy

| Direction | Default | Configurable? | Description |
|-----------|---------|---------------|-------------|
| **Read**  | true    | No (for core objects) | Listing and Assessment can read jobs/candidates/applications that originated in Bullhorn. The adapter translates on the fly or via a materialized local mirror. |
| **Write** | configurable | Yes (per tenant or per entity) | Some customers want FatTalent products to **create** jobs or candidates in Bullhorn. Others treat Bullhorn as read-primary and only want assessment results written back (as Notes). The adapter must honor a tenant-level `writeMode` setting: `none` \| `assessments_only` \| `full`. |

**Common patterns:**

- **Assessments only (recommended starting point):** Create Candidate/Application records in FatTalent Management as a local mirror (or use Bullhorn as primary for those too), but always write `AssessmentResult` back into Bullhorn as a Note on the Candidate or the JobSubmission. This gives recruiters visibility inside the tool they already live in.
- **Full bidirectional (advanced):** Jobs and Candidates created in Listing flow are pushed to Bullhorn. Changes in Bullhorn are pulled on read or via webhooks (if available).

---

## Authentication & Tenant Config

- Bullhorn REST API uses OAuth2 (or session-based with client credentials + refresh).
- Credentials and instance URL are stored **per tenant** in an encrypted integration config store (never in source).
- The adapter is instantiated with a tenant context that includes the Bullhorn auth material (resolved at runtime, not baked in).
- Rate limits and Bullhorn API quotas must be respected; implement backoff + circuit breaking.

Example tenant integration record (conceptual):

```json
{
  "tenant": "acme-health",
  "systemOfRecord": "bullhorn",
  "bullhorn": {
    "instanceUrl": "https://rest.bullhornstaffing.com/...",
    "clientId": "...",
    "clientSecret": "...",
    "writeMode": "assessments_only"
  }
}
```

---

## Error & Partial Failure Handling

- If Bullhorn is unreachable for a read, the adapter should fail closed (return empty or cached data with a warning) rather than 500 the entire Listing or Assessment flow.
- Assessment attachment writes are **best effort** in some modes. If the write to Bullhorn fails, the result may still be stored locally (in FatTalent Management mirror) and a reconciliation job can retry. The important thing is that the candidate experience (seeing their score) is not blocked by the external write.
- All adapter calls must be instrumented (latency, errors, Bullhorn request ids) for observability.

---

## Testing & Contract Verification

- The adapter **must** pass the shared port contract test suite (see domain playbook).
- In addition, it should have Bullhorn-specific integration tests (using a sandbox or recorded fixtures) that verify:
  - Roundtrip of a JobOrder → canonical Job → back to JobOrder fields that matter
  - Assessment result written as Note (or attachment) and re-readable with evidence intact
  - Tenant isolation (no leakage across Bullhorn accounts when multiple tenants are configured)
- Use the same "Healthcare Cloud Architect" demo job seeded in Bullhorn sandboxes for end-to-end vertical slice tests.

---

## Non-Negotiables

1. **Port fidelity is absolute.** If the canonical `Job` type gains a field, the adapter must map it (even if as a no-op or JSON blob in a Bullhorn custom field) before the higher-level products start using the field.
2. **No direct calls from Listing or Assessment.** Those layers must never import Bullhorn types or clients.
3. **Write behavior is explicitly configured.** Never default to mutating a customer's Bullhorn unless `writeMode` permits it.
4. **Evidence travels.** The full assessment JSON (with evidence, gaps, questions) must be recoverable when reading an Application or Candidate later, whether the underlying store is Bullhorn or FatTalent Management.

---

## Related

- `fattalent.management.domain.agentx.md` — The Port + canonical shapes
- `fattalent.management.playbook.agentx.md` — Reference (FatTalent) implementation
- `workday.management.adapter.agentx.md` — The other major adapter
- `fattalent.platform.playbook.agentx.md` — The interchangeability rule and build plan
- `geni.assessment.service.agentx.md` — Assessment results that get written back via this adapter