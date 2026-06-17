# FatTalent Assessment Playbook

**Document ID:** `fattalent.assessment.playbook.agentx.md`  
**Audience:** AI builders for evaluation, scoring, recommendation, and evidence surfaces  
**Product:** FatTalent Talent Assessment  
**agentx:** fattalent-assessment  
**Powered by:** `geni.assessment.service.agentx.md` (Geni engine)  
**Depends on:** `fattalent.management.domain.agentx.md` (TalentManagementPort for attach/get)  
**Publishes:** `assessment.completed`  
**Last updated:** 2026-06-16

---

## Mission

Evaluate candidates. Generate recommendations. Store evidence.

Talent Assessment turns a job + candidate (resume + optional conversation/context) into a structured, defensible, explainable recommendation that can be attached to the candidate record in any system of record.

---

## Owns

| Entity             | Purpose |
|--------------------|---------|
| `AssessmentRun`    | The execution record: inputs, raw LLM responses, timing, provider used, prompt version |
| `FitScore`         | The numeric + band result (`overallFitScore`, recommendation enum) |
| `Evidence`         | Specific excerpts from resume + (future) conversation that support scores/gaps |
| `GapAnalysis`      | `matchedSkills`, `missingSkills`, `gaps[]` with severity/impact |
| `InterviewQuestions` | AI-generated, role-specific questions derived from gaps and requirements |

Assessment does **not** own the long-term storage of the candidate or application — it attaches results via the `TalentManagementPort.assessments()`.

---

## Assessment Output Schema (Canonical)

All assessment results — whether from the Geni service, widget, or API — **must** conform to this shape (or a strict superset validated by Zod in `@fattalent/domain`).

```json
{
  "overallFitScore": 86,
  "recommendation": "strong_match",
  "matchedSkills": ["AWS", "HIPAA compliance programs", "Infrastructure as Code"],
  "missingSkills": ["Epic Systems integration experience"],
  "gaps": [
    {
      "area": "Domain experience",
      "detail": "Limited exposure to large-scale health system EHR integrations",
      "severity": "medium",
      "mitigation": "Strong transferable experience with Cerner migrations"
    }
  ],
  "evidence": [
    {
      "claim": "Led HIPAA-compliant cloud migration for 3 hospitals",
      "source": "resume",
      "excerpt": "Directed the migration of on-prem workloads to AWS for Regional Health System under a BAA...",
      "confidence": 0.92
    }
  ],
  "interviewQuestions": [
    "Walk us through how you would approach a Cerner-to-Epic transition in a multi-hospital system.",
    "Describe a time you had to balance security/compliance requirements against delivery speed."
  ],
  "summary": "Strong technical and compliance background. Gap in specific EHR platform depth is mitigable with demonstrated learning agility.",
  "provider": "anthropic",
  "model": "claude-3-7-sonnet-20250219",
  "assessedAt": "2026-06-16T17:22:00Z"
}
```

**Recommendation enum (recommended):** `strong_match` | `good_match` | `moderate_match` | `weak_match` | `not_recommended`

**Never invent experience.** The Geni service contract explicitly forbids hallucinating bullet points or dates the candidate did not provide.

---

## Input Contract (to Geni Service)

See `geni.assessment.service.agentx.md` for full details. Minimum:

```json
{
  "job": { "title": "...", "requirements": [...], "description": "..." },
  "candidate": { "name": "...", "email": "..." },
  "resume": { "text": "...", "parsed": { "skills": [...], "experience": [...] } }
}
```

Optional future: conversation transcript, work sample links, etc.

---

## Features & Capabilities

| Capability               | Description |
|--------------------------|-------------|
| Fit scoring              | 0-100 overall + per-dimension or per-requirement breakdown |
| Gap analysis             | Explicit missing vs matched, with mitigations |
| Evidence-backed          | Every high-impact claim must cite source excerpt + confidence |
| Interview question gen   | 3–8 targeted questions that probe the gaps |
| Recommendation           | Actionable band + rationale |
| Re-run / compare         | Ability to re-assess with updated resume or new JD version |
| Attach to record         | Persist via port so it lives with the Candidate/Application in any SoR |

---

## Events

**Publishes:**

- `assessment.completed`
  - Payload (minimum): `{ tenant, assessmentRunId, jobId, candidateId, applicationId?, overallFitScore, recommendation, provider }`

Downstream consumers can react (update dashboards, trigger notifications, enqueue adapter writes, etc.).

---

## Integration with Listing & Management

1. **From Listing:** After `application.submitted`, the candidate can be offered an immediate assessment. Listing passes `jobId` + `candidateId` (or guest resume). Assessment service runs, then calls `assessments().attach(...)` through the port to store the result against the Application/Candidate.
2. **Direct / Widget:** The Geni Assessment Widget (see its playbook) can run stand-alone for a public job and still persist the result if a `tenant` + `jobId` context is provided.
3. **Management surfaces:** Assessment results appear on Candidate and Application records. Recruiters can view full evidence, re-run, or export interview questions.

**Critical:** Assessment code path only ever talks to:
- The Geni engine (via service interface)
- The `TalentManagementPort` (to read Job/Candidate context and to attach results)

It must **not** import concrete management or adapter modules.

---

## Storage & Lifecycle

- `AssessmentRun` records may be stored in the FatTalent Management persistence (or a dedicated assessment store) for audit/replay.
- The **result snapshot** is also attached to the Application/Candidate in the SoR via the port. This means even when the underlying SoR is Bullhorn or Workday, the assessment evidence travels with the candidate record (as a Note, Attachment, or custom object depending on the adapter mapping).
- Retention and PII rules are governed by tenant config + platform privacy policy (GDPR/CCPA baseline).

---

## Non-Negotiables

1. **Schema is law.** Output must validate against the canonical Zod schema before being returned or attached. Reject and log on mismatch.
2. **Evidence over vibes.** High scores without supporting excerpts are invalid. The service must produce `evidence[]`.
3. **Provider abstraction.** Callers do not hard-code "Claude" or "GPT". The engine selects or is configured.
4. **No direct SoR coupling.** Use the port for all persistence of results.
5. **Prompt contract fidelity.** The Geni service prompt rules ("Assess candidate against job. Never invent experience.") are binding.

---

## UI Surfaces (Implemented on BREEZ)

- Assessment runner page (hosted)
- Result report view (rich, with expandable evidence, gap table, question list)
- Re-run controls (for authorized users)
- Widget host component (for embeds)
- Management console views: "Candidates with recent assessments", "Top fits for Job X"

All UI fetches through Eden-typed Elysia endpoints that ultimately delegate to the assessment service + port.

---

## Related

- `geni.assessment.service.agentx.md` — The actual AI engine and prompt contract (read this before touching scoring logic)
- `fattalent.assessment.widget.agentx.md`
- `fattalent.listing.playbook.agentx.md`
- `fattalent.management.domain.agentx.md`
- `fattalent.platform.playbook.agentx.md` (architectural rule)