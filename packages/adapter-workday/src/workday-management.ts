import type { TalentManagementPort } from '@fattalent/core-ports';
import type {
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
  SourceRef,
} from '@fattalent/domain';
import { getStore, seedDemoData } from '@fattalent/management';

/**
 * Workday adapter — implements TalentManagementPort.
 * Maps canonical Talent Domain entities to/from Workday concepts:
 *   Job → Job Requisition
 *   Candidate → Candidate / Prospect
 *   Application → Candidate Application
 *   AssessmentResult → Assessment Attachment
 *
 * Demo: uses shared in-memory projection with Workday SourceRef tags.
 * Production: replace store calls with Workday REST/RaaS integrations.
 */
export class WorkdayTalentManagement implements TalentManagementPort {
  readonly systemOfRecord = 'workday' as const;

  constructor() {
    if (getStore().jobs.length === 0) {
      seedDemoData('workday');
    }
  }

  private wdSource(entity: string, id: string): SourceRef {
    return { sourceSystem: 'workday', sourceEntity: entity, sourceId: id };
  }

  organization = {
    get: async (tenantId: string): Promise<Organization | null> => {
      const org = getStore().organizations.find(o => o.tenantId === tenantId);
      if (!org) return null;
      return { ...org, defaultSystemOfRecord: 'workday' };
    },
  };

  jobs = {
    get: async (idOrSlug: string, tenantId: string): Promise<Job> => {
      const job = getStore().jobs.find(
        j => j.tenantId === tenantId && (j.id === idOrSlug || j.listingSlug === idOrSlug)
      );
      if (!job) throw new Error('Job not found');
      return job;
    },

    search: async (criteria: JobSearchCriteria): Promise<Job[]> => {
      let results = getStore().jobs.filter(j => j.tenantId === criteria.tenantId);
      if (criteria.status) results = results.filter(j => j.status === criteria.status);
      if (criteria.query) {
        const q = criteria.query.toLowerCase();
        results = results.filter(j => j.title.toLowerCase().includes(q));
      }
      const limit = criteria.limit ?? 50;
      const offset = criteria.offset ?? 0;
      return results.slice(offset, offset + limit);
    },

    create: async (input: JobCreateInput): Promise<Job> => {
      throw new Error('Workday write path not implemented in demo — use FatTalent Mini Backend for creates');
    },

    update: async (_id: string, _tenantId: string, _patch: JobPatch): Promise<Job> => {
      throw new Error('Workday write path not implemented in demo');
    },
  };

  candidates = {
    get: async (id: string, tenantId: string): Promise<Candidate> => {
      const c = getStore().candidates.find(x => x.id === id && x.tenantId === tenantId);
      if (!c) throw new Error('Candidate not found');
      return c;
    },

    search: async (criteria: CandidateSearchCriteria): Promise<Candidate[]> => {
      return getStore().candidates.filter(c => c.tenantId === criteria.tenantId);
    },

    create: async (_input: CandidateCreateInput): Promise<Candidate> => {
      throw new Error('Workday write path not implemented in demo');
    },

    update: async (_id: string, _tenantId: string, _patch: CandidatePatch): Promise<Candidate> => {
      throw new Error('Workday write path not implemented in demo');
    },
  };

  applications = {
    create: async (_input: ApplicationCreateInput): Promise<Application> => {
      throw new Error('Workday write path not implemented in demo');
    },

    update: async (_id: string, _tenantId: string, _patch: ApplicationPatch): Promise<Application> => {
      throw new Error('Workday write path not implemented in demo');
    },

    get: async (id: string, tenantId: string): Promise<Application> => {
      const a = getStore().applications.find(x => x.id === id && x.tenantId === tenantId);
      if (!a) throw new Error('Application not found');
      return a;
    },

    list: async (tenantId: string, jobId?: string): Promise<Application[]> => {
      let results = getStore().applications.filter(a => a.tenantId === tenantId);
      if (jobId) results = results.filter(a => a.jobId === jobId);
      return results;
    },
  };

  assessments = {
    attach: async (input: AssessmentResult): Promise<AssessmentResult> => {
      const result: AssessmentResult = {
        ...input,
        sources: [this.wdSource('Assessment_Attachment', input.id)],
      };
      getStore().assessments.push(result);
      return result;
    },

    get: async (id: string, tenantId: string): Promise<AssessmentResult> => {
      const a = getStore().assessments.find(x => x.id === id && x.tenantId === tenantId);
      if (!a) throw new Error('Assessment not found');
      return a;
    },

    getForApplication: async (applicationId: string, tenantId: string): Promise<AssessmentResult | null> => {
      return getStore().assessments.find(
        a => a.applicationId === applicationId && a.tenantId === tenantId
      ) ?? null;
    },

    getForCandidate: async (candidateId: string, tenantId: string): Promise<AssessmentResult[]> => {
      return getStore().assessments.filter(
        a => a.candidateId === candidateId && a.tenantId === tenantId
      );
    },

    list: async (tenantId: string, applicationId?: string): Promise<AssessmentResult[]> => {
      let results = getStore().assessments.filter(a => a.tenantId === tenantId);
      if (applicationId) results = results.filter(a => a.applicationId === applicationId);
      return results;
    },
  };
}

export function createWorkdayTalentManagement(): TalentManagementPort {
  return new WorkdayTalentManagement();
}
