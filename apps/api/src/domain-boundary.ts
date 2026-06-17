import {
  parseDomain,
  tenantFromQuery,
  CreateJobInputSchema,
  JobPatchSchema,
  PublicApplyInputSchema,
  AttachAssessmentRequestSchema,
  JobSearchCriteriaSchema,
} from '@fattalent/domain';

function normalizeJobBody(body: unknown): unknown {
  if (!body || typeof body !== 'object') return body;
  const raw = { ...(body as Record<string, unknown>) };
  if (raw.slug && !raw.listingSlug) raw.listingSlug = raw.slug;
  if (raw.requirements && !raw.requiredSkills) raw.requiredSkills = raw.requirements;
  if (typeof raw.location === 'string') {
    raw.location =
      raw.location.toLowerCase() === 'remote' ? { remote: true } : { city: raw.location };
  }
  delete raw.slug;
  delete raw.requirements;
  delete raw.sourceSystem;
  return raw;
}

function normalizeTenantBody(body: unknown): Record<string, unknown> {
  const raw = (body ?? {}) as Record<string, unknown>;
  return { ...raw, tenantId: tenantFromQuery(raw) };
}

export function validationError(flatten: { fieldErrors: Record<string, string[]>; formErrors: string[] }) {
  return { error: 'Domain validation failed', details: flatten };
}

export { parseDomain, tenantFromQuery };

export function parseJobQuery(query: Record<string, unknown>) {
  return parseDomain(JobSearchCriteriaSchema, {
    tenantId: tenantFromQuery(query),
    status: query.status,
    query: query.search ?? query.query,
    limit: query.limit ? Number(query.limit) : undefined,
    offset: query.offset ? Number(query.offset) : undefined,
  });
}

export function parseCreateJob(body: unknown, tenantId: string) {
  const parsed = parseDomain(CreateJobInputSchema, normalizeJobBody(body));
  if (!parsed.success) return parsed;
  return { success: true as const, data: { ...parsed.data, tenantId } };
}

export function parseUpdateJob(body: unknown) {
  const raw = normalizeTenantBody(body);
  const { tenant, tenantId: _tid, ...patch } = raw;
  const parsed = parseDomain(JobPatchSchema, normalizeJobBody(patch));
  return { tenantId: tenantFromQuery(raw), parsed };
}

export function parsePublicApply(body: unknown) {
  const raw = normalizeTenantBody(body);
  return parseDomain(PublicApplyInputSchema, {
    tenantId: raw.tenantId,
    jobSlug: raw.jobSlug,
    name: raw.name,
    email: raw.email,
    resumeText: raw.resumeText,
  });
}

export function parseAttachAssessment(body: unknown) {
  const raw = normalizeTenantBody(body);
  return parseDomain(AttachAssessmentRequestSchema, {
    tenantId: raw.tenantId,
    applicationId: raw.applicationId,
    result: raw.result,
  });
}
