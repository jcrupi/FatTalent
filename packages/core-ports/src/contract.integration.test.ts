import { describe, expect, test, beforeEach } from 'bun:test';
import { randomUUID } from 'crypto';
import { resetStore, seedDemoData, FatTalentManagement } from '@fattalent/management';
import { createWorkdayTalentManagement } from '@fattalent/adapter-workday';
import { DEMO_JOB_IDS, DEMO_TENANT, JobSchema } from '@fattalent/domain';
import { assertPortShape } from './contract.test';

describe('TalentManagementPort — FatTalent Mini Backend', () => {
  let port: FatTalentManagement;

  beforeEach(() => {
    resetStore();
    seedDemoData('fattalent');
    port = new FatTalentManagement();
  });

  test('implements grouped port surface', () => {
    expect(assertPortShape(port).hasJobsGet).toBe(true);
    expect(port.systemOfRecord).toBe('fattalent');
  });

  test('jobs validate against Talent Domain Zod schemas', async () => {
    const jobs = await port.jobs.search({ tenantId: DEMO_TENANT, status: 'open' });
    expect(jobs.length).toBeGreaterThan(0);
    jobs.forEach(j => expect(() => JobSchema.parse(j)).not.toThrow());
  });

  test('apply + assess + attach flow', async () => {
    const job = await port.jobs.get(DEMO_JOB_IDS.healthcareCloud, DEMO_TENANT);
    const candidate = await port.candidates.create({
      tenantId: DEMO_TENANT,
      fullName: 'Test User',
      email: 'test@example.com',
      resumeText: 'Cloud architect',
    });
    const application = await port.applications.create({
      tenantId: DEMO_TENANT,
      jobId: job.id,
      candidateId: candidate.id,
    });
    const attached = await port.assessments.attach({
      id: randomUUID(),
      tenantId: DEMO_TENANT,
      applicationId: application.id,
      candidateId: candidate.id,
      jobId: job.id,
      overallFitScore: 86,
      recommendation: 'strong_match',
      summary: 'Strong match',
      matchedSkills: ['AWS'],
      missingSkills: [],
      evidence: [],
      gaps: [],
      interviewQuestions: [],
      createdAt: new Date().toISOString(),
    });
    expect(attached.overallFitScore).toBe(86);
    const found = await port.assessments.getForApplication(application.id, DEMO_TENANT);
    expect(found?.id).toBe(attached.id);
  });
});

describe('TalentManagementPort — Workday adapter', () => {
  beforeEach(() => {
    resetStore();
    seedDemoData('workday');
  });

  test('reports workday as system of record', () => {
    const port = createWorkdayTalentManagement();
    expect(port.systemOfRecord).toBe('workday');
  });

  test('jobs carry Workday SourceRef', async () => {
    const port = createWorkdayTalentManagement();
    const job = await port.jobs.get(DEMO_JOB_IDS.healthcareCloud, DEMO_TENANT);
    expect(job.sources[0]?.sourceSystem).toBe('workday');
    expect(job.sources[0]?.sourceEntity).toBe('Job_Requisition');
  });
});
