import type { TalentManagementPort } from '@fattalent/core-ports';
import type {
  SystemOfRecord,
  Job,
  JobSearchCriteria,
  JobCreateInput,
  JobPatch,
  Candidate,
  CandidateSearchCriteria,
  CandidateCreateInput,
  CandidatePatch,
  Application,
  ApplicationCreateInput,
  ApplicationPatch,
  AssessmentResult,
  Organization,
} from '@fattalent/domain';
import {
  JobSchema,
  CandidateSchema,
  ApplicationSchema,
  AssessmentResultSchema,
  JobCreateInputSchema,
  JobPatchSchema,
  CandidateCreateInputSchema,
  ApplicationCreateInputSchema,
} from '@fattalent/domain';
import { randomUUID } from 'crypto';
import { getStore, seedDemoData } from './in-memory-store';

function nowIso() {
  return new Date().toISOString();
}

function fattalentSource(entity: string, id: string) {
  return {
    sourceSystem: 'fattalent' as const,
    sourceEntity: entity,
    sourceId: id,
  };
}

/**
 * FatTalent Mini Backend — default System of Record.
 * Implements TalentManagementPort per fattalent.talent.domain.agentx.md
 */
export class FatTalentManagement implements TalentManagementPort {
  readonly systemOfRecord: SystemOfRecord = 'fattalent';

  constructor() {
    if (getStore().jobs.length === 0) {
      seedDemoData('fattalent');
    }
  }

  organization = {
    get: async (tenantId: string): Promise<Organization | null> => {
      return getStore().organizations.find(o => o.tenantId === tenantId) ?? null;
    },
  };

  jobs = {
    get: async (idOrSlug: string, tenantId: string): Promise<Job> => {
      const store = getStore();
      const found = store.jobs.find(
        j => j.tenantId === tenantId && (j.id === idOrSlug || j.listingSlug === idOrSlug)
      );
      if (!found) throw new Error('Job not found');
      return JobSchema.parse(found);
    },

    search: async (criteria: JobSearchCriteria): Promise<Job[]> => {
      const store = getStore();
      let results = store.jobs.filter(j => j.tenantId === criteria.tenantId);
      if (criteria.status) results = results.filter(j => j.status === criteria.status);
      if (criteria.query) {
        const q = criteria.query.toLowerCase();
        results = results.filter(j =>
          j.title.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          j.requiredSkills.some(s => s.toLowerCase().includes(q))
        );
      }
      const limit = criteria.limit ?? 50;
      const offset = criteria.offset ?? 0;
      return results.slice(offset, offset + limit).map(j => JobSchema.parse(j));
    },

    create: async (input: JobCreateInput): Promise<Job> => {
      const parsed = JobCreateInputSchema.parse(input);
      const id = randomUUID();
      const job = JobSchema.parse({
        id,
        tenantId: parsed.tenantId,
        listingSlug: parsed.listingSlug,
        descriptionHtml: parsed.descriptionHtml,
        sources: [fattalentSource('fattalent_jobs', id)],
        title: parsed.title,
        status: parsed.status ?? 'draft',
        company: parsed.company,
        location: parsed.location,
        employmentType: parsed.employmentType,
        description: parsed.description,
        responsibilities: parsed.responsibilities ?? [],
        requiredSkills: parsed.requiredSkills ?? [],
        niceToHaveSkills: parsed.niceToHaveSkills ?? [],
        minYearsExperience: parsed.minYearsExperience,
        assessmentEnabled: parsed.assessmentEnabled ?? true,
      });
      getStore().jobs.push(job);
      return job;
    },

    update: async (id: string, tenantId: string, patch: JobPatch): Promise<Job> => {
      JobPatchSchema.parse(patch);
      const store = getStore();
      const idx = store.jobs.findIndex(j => j.id === id && j.tenantId === tenantId);
      if (idx === -1) throw new Error('Job not found');
      const updated = JobSchema.parse({ ...store.jobs[idx], ...patch });
      store.jobs[idx] = updated;
      return updated;
    },
  };

  candidates = {
    get: async (id: string, tenantId: string): Promise<Candidate> => {
      const found = getStore().candidates.find(c => c.id === id && c.tenantId === tenantId);
      if (!found) throw new Error('Candidate not found');
      return CandidateSchema.parse(found);
    },

    search: async (criteria: CandidateSearchCriteria): Promise<Candidate[]> => {
      let results = getStore().candidates.filter(c => c.tenantId === criteria.tenantId);
      if (criteria.query) {
        const q = criteria.query.toLowerCase();
        results = results.filter(c =>
          c.fullName.toLowerCase().includes(q) || (c.email?.toLowerCase().includes(q) ?? false)
        );
      }
      const limit = criteria.limit ?? 50;
      const offset = criteria.offset ?? 0;
      return results.slice(offset, offset + limit).map(c => CandidateSchema.parse(c));
    },

    create: async (input: CandidateCreateInput): Promise<Candidate> => {
      const parsed = CandidateCreateInputSchema.parse(input);
      const id = randomUUID();
      const candidate = CandidateSchema.parse({
        id,
        tenantId: parsed.tenantId,
        type: 'candidate',
        sources: [fattalentSource('fattalent_candidates', id)],
        fullName: parsed.fullName,
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        email: parsed.email,
        phone: parsed.phone,
        mobile: parsed.mobile,
        title: parsed.title,
        status: parsed.status,
        location: parsed.location,
        skills: parsed.skills ?? [],
        candidateStatus: parsed.candidateStatus,
        stage: parsed.stage,
        disposition: parsed.disposition,
        resumeText: parsed.resumeText,
        resumeFileUrl: parsed.resumeFileUrl,
        linkedinUrl: parsed.linkedinUrl,
        yearsExperience: parsed.yearsExperience,
      });
      getStore().candidates.push(candidate);
      return candidate;
    },

    update: async (id: string, tenantId: string, patch: CandidatePatch): Promise<Candidate> => {
      const store = getStore();
      const idx = store.candidates.findIndex(c => c.id === id && c.tenantId === tenantId);
      if (idx === -1) throw new Error('Candidate not found');
      const updated = CandidateSchema.parse({ ...store.candidates[idx], ...patch });
      store.candidates[idx] = updated;
      return updated;
    },
  };

  applications = {
    create: async (input: ApplicationCreateInput): Promise<Application> => {
      const parsed = ApplicationCreateInputSchema.parse(input);
      const id = randomUUID();
      const ts = nowIso();
      const application = ApplicationSchema.parse({
        id,
        tenantId: parsed.tenantId,
        sources: [fattalentSource('fattalent_applications', id)],
        candidateId: parsed.candidateId,
        jobId: parsed.jobId,
        status: parsed.status ?? 'submitted',
        stage: parsed.stage,
        sourceUrl: parsed.sourceUrl,
        sourceWidget: parsed.sourceWidget ?? false,
        createdAt: ts,
        updatedAt: ts,
      });
      getStore().applications.push(application);
      return application;
    },

    update: async (id: string, tenantId: string, patch: ApplicationPatch): Promise<Application> => {
      const store = getStore();
      const idx = store.applications.findIndex(a => a.id === id && a.tenantId === tenantId);
      if (idx === -1) throw new Error('Application not found');
      const updated = ApplicationSchema.parse({
        ...store.applications[idx],
        ...patch,
        updatedAt: nowIso(),
      });
      store.applications[idx] = updated;
      return updated;
    },

    get: async (id: string, tenantId: string): Promise<Application> => {
      const found = getStore().applications.find(a => a.id === id && a.tenantId === tenantId);
      if (!found) throw new Error('Application not found');
      return ApplicationSchema.parse(found);
    },

    list: async (tenantId: string, jobId?: string): Promise<Application[]> => {
      let results = getStore().applications.filter(a => a.tenantId === tenantId);
      if (jobId) results = results.filter(a => a.jobId === jobId);
      return results.map(a => ApplicationSchema.parse(a));
    },
  };

  assessments = {
    attach: async (input: AssessmentResult): Promise<AssessmentResult> => {
      const id = input.id || randomUUID();
      const result = AssessmentResultSchema.parse({
        ...input,
        id,
        sources: input.sources?.length
          ? input.sources
          : [fattalentSource('fattalent_assessment_results', id)],
        createdAt: input.createdAt || nowIso(),
      });
      getStore().assessments.push(result);

      if (result.applicationId && result.tenantId) {
        const appIdx = getStore().applications.findIndex(
          a => a.id === result.applicationId && a.tenantId === result.tenantId
        );
        if (appIdx >= 0) {
          getStore().applications[appIdx] = ApplicationSchema.parse({
            ...getStore().applications[appIdx],
            status: 'assessment_completed',
            updatedAt: nowIso(),
          });
        }
      }

      return result;
    },

    get: async (id: string, tenantId: string): Promise<AssessmentResult> => {
      const found = getStore().assessments.find(a => a.id === id && a.tenantId === tenantId);
      if (!found) throw new Error('Assessment not found');
      return AssessmentResultSchema.parse(found);
    },

    getForApplication: async (applicationId: string, tenantId: string): Promise<AssessmentResult | null> => {
      const found = getStore().assessments.find(
        a => a.applicationId === applicationId && a.tenantId === tenantId
      );
      return found ? AssessmentResultSchema.parse(found) : null;
    },

    getForCandidate: async (candidateId: string, tenantId: string): Promise<AssessmentResult[]> => {
      return getStore().assessments
        .filter(a => a.candidateId === candidateId && a.tenantId === tenantId)
        .map(a => AssessmentResultSchema.parse(a));
    },

    list: async (tenantId: string, applicationId?: string): Promise<AssessmentResult[]> => {
      let results = getStore().assessments.filter(a => a.tenantId === tenantId);
      if (applicationId) results = results.filter(a => a.applicationId === applicationId);
      return results.map(a => AssessmentResultSchema.parse(a));
    },
  };
}

export function createFatTalentManagement(): TalentManagementPort {
  return new FatTalentManagement();
}
