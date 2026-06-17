import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { staticPlugin } from '@elysiajs/static';

import { createTalentManagementPortFromEnv } from '@fattalent/core-ports';
import { seedDemoData } from '@fattalent/management';
import { assessCandidate } from '@fattalent/assessment-engine';
import { randomUUID } from 'crypto';
import {
  parseJobQuery,
  parseCreateJob,
  parseUpdateJob,
  parsePublicApply,
  parseAttachAssessment,
  validationError,
  tenantFromQuery,
} from './domain-boundary';

/**
 * FatApp API — all routes via TalentManagementPort only.
 * Domain: fattalent.talent.domain.agentx.md • @fattalent/domain
 */
const port = createTalentManagementPortFromEnv();
const isProd = process.env.NODE_ENV === 'production';

const app = new Elysia()
  .use(cors())
  .use(swagger({ path: '/docs' }))
  .use(isProd ? staticPlugin({ assets: 'public', prefix: '/' }) : (a) => a)

  .get('/health', () => ({
    status: 'ok',
    time: new Date().toISOString(),
    domain: 'fattalent.talent.domain.agentx.md',
    systemOfRecord: port.systemOfRecord,
    port: 'TalentManagementPort',
  }))

  .get('/api/v1/public/organization', async ({ query }) => {
    const tenantId = tenantFromQuery(query as Record<string, unknown>);
    const organization = await port.organization.get(tenantId);
    if (!organization) return { error: 'Organization not found' };
    return { organization };
  })

  .get('/api/v1/public/jobs', async ({ query }) => {
    const parsed = parseJobQuery(query as Record<string, unknown>);
    if (!parsed.success) return validationError(parsed.error);
    const jobs = await port.jobs.search({ ...parsed.data, status: 'open' });
    return { jobs };
  })

  .get('/api/v1/public/jobs/:slug', async ({ params, query }) => {
    const tenantId = tenantFromQuery(query as Record<string, unknown>);
    try {
      const job = await port.jobs.get(params.slug, tenantId);
      return { job };
    } catch {
      return { error: 'Job not found' };
    }
  })

  .post('/api/v1/public/apply', async ({ body }) => {
    const parsed = parsePublicApply(body);
    if (!parsed.success) return validationError(parsed.error);

    const { tenantId, jobSlug, name, email, resumeText } = parsed.data;

    let job;
    try {
      job = await port.jobs.get(jobSlug, tenantId);
    } catch {
      return { error: 'Job not found' };
    }

    const candidate = await port.candidates.create({
      tenantId,
      fullName: name,
      email,
      resumeText: resumeText || '',
    });

    const application = await port.applications.create({
      tenantId,
      jobId: job.id,
      candidateId: candidate.id,
      status: 'submitted',
      sourceWidget: false,
    });

    return {
      candidate,
      application,
      job,
      message: 'Application created. You can now run assessment.',
    };
  })

  .post('/api/v1/assess', async ({ body }) => {
    const { tenantId = 'demo', jobSlug, candidateId, name, email, resumeText } = body as any;

    let job;
    try {
      job = await port.jobs.get(jobSlug, tenantId);
    } catch {
      return { error: 'Job not found' };
    }

    let candidate = candidateId
      ? await port.candidates.get(candidateId, tenantId).catch(() => null)
      : null;

    if (!candidate && name && email) {
      candidate = await port.candidates.create({
        tenantId,
        fullName: name,
        email,
        resumeText: resumeText || '',
      });
    }

    if (!candidate) {
      return { error: 'Candidate not found and insufficient data to create one' };
    }

    const result = await assessCandidate({
      job: {
        id: job.id,
        title: job.title,
        description: job.description,
        requiredSkills: job.requiredSkills,
      },
      candidate: { id: candidate.id, name: candidate.fullName, email: candidate.email! },
      resume: { text: resumeText || candidate.resumeText || '' },
      tenantId,
    });

    return { result, job, candidate };
  })

  .post('/api/v1/assessments/attach', async ({ body }) => {
    const parsed = parseAttachAssessment(body);
    if (!parsed.success) return validationError(parsed.error);

    const { tenantId, applicationId, result } = parsed.data;
    let application;
    try {
      application = await port.applications.get(applicationId, tenantId);
    } catch {
      return { error: 'Application not found' };
    }

    const attached = await port.assessments.attach({
      ...result,
      id: randomUUID(),
      tenantId,
      applicationId,
      candidateId: application.candidateId,
      jobId: application.jobId,
      createdAt: new Date().toISOString(),
    });

    return { attached };
  })

  .get('/api/v1/management/jobs', async ({ query }) => {
    const parsed = parseJobQuery(query as Record<string, unknown>);
    if (!parsed.success) return validationError(parsed.error);
    return { jobs: await port.jobs.search(parsed.data) };
  })

  .post('/api/v1/management/jobs', async ({ body }) => {
    const tenantId = tenantFromQuery((body ?? {}) as Record<string, unknown>);
    const parsed = parseCreateJob(body, tenantId);
    if (!parsed.success) return validationError(parsed.error);
    if (!parsed.data.title) return { error: 'title is required' };
    const job = await port.jobs.create(parsed.data);
    return { job };
  })

  .patch('/api/v1/management/jobs/:id', async ({ params, body }) => {
    const { tenantId, parsed } = parseUpdateJob(body);
    if (!parsed.success) return validationError(parsed.error);
    try {
      const job = await port.jobs.update(params.id, tenantId, parsed.data);
      return { job };
    } catch {
      return { error: 'Job not found' };
    }
  })

  .get('/api/v1/management/jobs/:id', async ({ params, query }) => {
    const tenantId = tenantFromQuery(query as Record<string, unknown>);
    try {
      const job = await port.jobs.get(params.id, tenantId);
      return { job };
    } catch {
      return { error: 'Job not found' };
    }
  })

  .post('/api/v1/management/reseed', async () => {
    if (isProd) return { error: 'Reseed disabled in production' };
    const { jobs } = seedDemoData(port.systemOfRecord);
    return { ok: true, count: jobs.length, systemOfRecord: port.systemOfRecord };
  })

  .get('/api/v1/management/applications', async ({ query }) => {
    const tenantId = tenantFromQuery(query as Record<string, unknown>);
    const jobId = query.jobId as string | undefined;
    return { applications: await port.applications.list(tenantId, jobId) };
  })

  .get('/api/v1/management/candidates', async ({ query }) => {
    const tenantId = tenantFromQuery(query as Record<string, unknown>);
    return { candidates: await port.candidates.search({ tenantId }) };
  })

  .get('/api/v1/management/assessments', async ({ query }) => {
    const tenantId = tenantFromQuery(query as Record<string, unknown>);
    const applicationId = query.applicationId as string | undefined;
    return { assessments: await port.assessments.list(tenantId, applicationId) };
  })

  .get('/*', async ({ set }) => {
    if (!isProd) {
      return { error: 'Not found (dev mode — use Vite UI on :5173)' };
    }
    set.headers['content-type'] = 'text/html; charset=utf-8';
    return Bun.file('./public/index.html');
  })

  .listen(Number(process.env.PORT || 3000));

console.log(`🚀 FatTalent API running on port ${process.env.PORT || 3000}`);
console.log(`   Talent Domain • SoR: ${port.systemOfRecord} • TalentManagementPort`);
console.log(`   Set TALENT_SOR=workday|fattalent to switch System of Record`);

export type App = typeof app;
