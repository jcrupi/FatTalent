# Geni Assessment Service

**Document ID:** `geni.assessment.service.agentx.md`  
**Audience:** AI engineers building or modifying the evaluation engine, prompt authors, reviewers of assessment quality  
**Product:** Geni (AI Assessment Engine) — used by FatTalent Assessment  
**Input / Output:** Strict contracts defined below  
**Prompt Contract (binding):** "Assess candidate against job. Never invent experience."  
**Last updated:** 2026-06-16

---

## Mission

Geni is the **AI assessment engine** at the heart of FatTalent Talent Assessment.

It takes structured job + candidate + resume context and produces a high-fidelity, evidence-backed evaluation that powers recommendations, gap analysis, and interview planning — without hallucinating the candidate's background.

---

## Input Schema

```json
{
  "job": {
    "id": "job_123",
    "title": "Healthcare Cloud Architect",
    "description": "... full text or html-stripped ...",
    "requirements": ["AWS", "HIPAA", "Terraform", "Multi-region active-active"],
    "location": "Remote / US",
    "employmentType": "FULL_TIME"
  },
  "candidate": {
    "id": "cand_456",
    "name": "Alex Rivera",
    "email": "alex@example.com"
  },
  "resume": {
    "text": "Alex Rivera\nSenior Cloud Engineer at MedCloud Solutions...\n• Led HIPAA-compliant migration of 3 hospital systems to AWS...",
    "parsed": {
      "skills": ["AWS", "Terraform", "Python", "HIPAA compliance"],
      "experience": [
        { "title": "Senior Cloud Engineer", "company": "MedCloud Solutions", "start": "2021-03", "end": "2025-01", "bullets": ["..."] }
      ],
      "education": [...],
      "certifications": ["AWS Solutions Architect Professional"]
    }
  },
  "context": {
    "tenant": "acme-health",
    "assessmentMode": "standard"   // standard | deep | wfd (workforce development)
  }
}
```

`resume.parsed` is optional but recommended when available (from prior parsing or upload processing). The engine should still function with only `resume.text`.

---

## Output Schema (Canonical — matches AssessmentResult shape)

```json
{
  "overallFitScore": 86,
  "recommendation": "strong_match",
  "summary": "Strong technical and compliance background. Gap in specific EHR platform depth is mitigable with demonstrated learning agility.",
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
  "provider": "anthropic",
  "model": "claude-3-7-sonnet-20250219",
  "assessedAt": "2026-06-16T17:22:00Z"
}
```

All fields are **required** in the final validated output (some arrays may be empty). The engine must not return partial or free-form text.

---

## Prompt Contract (Non-Negotiable)

**System / Core Instruction (to be embedded in every assessment prompt):**

```
You are an expert technical recruiter and talent assessor for [Tenant/Company].

Assess the candidate against the job requirements.

Rules:
- Base every claim strictly on the provided resume text, parsed experience, and (if present) conversation transcript.
- NEVER invent experience, dates, companies, skills, or accomplishments the candidate did not explicitly provide.
- If information is missing or ambiguous, note it in gaps rather than assuming.
- For each high-impact claim in the output, include a supporting excerpt in the evidence array with source and confidence.
- Produce interview questions that specifically probe the identified gaps or high-variance areas.
- Return ONLY the JSON object matching the required schema. No markdown, no prose outside the JSON.

Return:
- overallFitScore (0-100 integer)
- recommendation (strong_match | good_match | moderate_match | weak_match | not_recommended)
- summary (1-3 sentences)
- matchedSkills (array of strings)
- missingSkills (array of strings)
- gaps (array of {area, detail, severity, mitigation?})
- evidence (array of {claim, source, excerpt, confidence})
- interviewQuestions (array of strings)
```

**Temperature:** 0 (or as close as provider allows) for reproducibility on scoring paths.

**Structured output:** Use provider JSON mode / tool calling / response format enforcement. Post-process with Zod validation; reject and retry (with bounded attempts) on schema violation.

---

## Provider Strategy (Multi-LLM)

The service must support at least:

- Anthropic (Claude 3.5 / 3.7 Sonnet or current flagship)
- OpenAI (GPT-4o / o-series as appropriate)
- Gemini (current stable)

Selection can be:
- Tenant-configured default
- A/B or fallback chain (e.g. primary Anthropic, fallback OpenAI on rate limit or quality signal)
- Cost/latency/quality routing in the future

All providers must be called through a thin, versioned abstraction so prompt contracts and output parsing remain consistent.

**Vercel AI SDK** is acceptable as a convenience layer if it does not hide the prompt contract or prevent temperature-0 + structured output control. Pure SDK usage is also fine (BREEZ heritage favors explicit control).

---

## Evidence & Anti-Hallucination

- Every significant claim that contributes to `overallFitScore` or a gap **must** have a corresponding `evidence` entry with a verbatim or near-verbatim `excerpt` from the supplied resume (or transcript).
- The model is explicitly instructed never to invent. Post-processing or a secondary "judge" pass can be used to flag low-evidence high scores.
- If the input resume is very thin, the output should reflect that (lower score or more "missingSkills" / "gaps" with "insufficient information" notes) rather than filling in from general knowledge.

---

## Integration Points

- Called by:
  - `fattalent.assessment` product surfaces (hosted runner)
  - `fattalent.assessment.widget` (via platform API)
  - Future batch / pipeline assessment jobs
- After producing a result:
  - The caller (Assessment product or widget backend) is responsible for attaching via `TalentManagementPort.attachAssessment(...)`.
  - The service itself should remain pure: input context → validated output. It does not know about ports or persistence.
- Must publish (or allow the caller to publish) the `assessment.completed` event with the key fields.

---

## Observability & Quality

- Log (with PII minimization): provider, model, token counts (prompt + completion), latency, overallFitScore, recommendation, tenant (hashed or id), job id (not title).
- Track schema validation failure rate and retry success.
- Maintain a small set of golden fixture assessments (known job + resume + expected band) for regression on prompt or model changes.
- Support "explain" mode for internal review: return the raw model response + parsed result + any judge signals.

---

## Non-Negotiables

1. **"Never invent experience" is a hard gate.** Any change to the prompt contract or engine that weakens this must be called out in architecture review and the relevant playbook.
2. **Output is always validated.** No unvalidated JSON leaves the service boundary.
3. **Evidence is mandatory for material claims.** A high `overallFitScore` with empty `evidence[]` is a bug.
4. **Provider agnostic at the call site.** Callers pass job/candidate/resume; they do not choose the model (except via tenant config).
5. **Temperature discipline.** Scoring, extraction, and recommendation paths use low/zero temperature. Creative or conversational paths (if added later) may use higher temp but must be clearly separated.

---

## Example Prompt Assembly (Illustrative)

```
<system>
[Core contract above]
</system>

<job>
Title: Healthcare Cloud Architect
Requirements: ...
Description: ...
</job>

<candidate>
Name: Alex Rivera
</candidate>

<resume>
[Full resume text or parsed sections]
</resume>

<instruction>
Produce the assessment JSON now.
</instruction>
```

Exact delimiters, XML vs markdown, and chain-of-thought policies are implementation details that should be tested against the golden fixtures. The spirit — clear separation of instructions vs candidate data, explicit "never invent" rule — is binding.

---

## Related

- `fattalent.assessment.playbook.agentx.md`
- `fattalent.assessment.widget.agentx.md`
- `fattalent.management.domain.agentx.md` (output shape)
- `fattalent.platform.playbook.agentx.md` (overall architecture)