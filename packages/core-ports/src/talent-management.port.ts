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

/**
 * TalentManagementPort — fattalent.talent.domain.agentx.md
 * All FatTalent apps call this interface. Never call Workday/Bullhorn directly.
 */
export interface TalentManagementPort {
  readonly systemOfRecord: SystemOfRecord;

  organization: {
    get(tenantId: string): Promise<Organization | null>;
  };

  jobs: {
    get(idOrSlug: string, tenantId: string): Promise<Job>;
    search(criteria: JobSearchCriteria): Promise<Job[]>;
    create(input: JobCreateInput): Promise<Job>;
    update(id: string, tenantId: string, patch: JobPatch): Promise<Job>;
  };

  candidates: {
    get(id: string, tenantId: string): Promise<Candidate>;
    search(criteria: CandidateSearchCriteria): Promise<Candidate[]>;
    create(input: CandidateCreateInput): Promise<Candidate>;
    update(id: string, tenantId: string, patch: CandidatePatch): Promise<Candidate>;
  };

  applications: {
    create(input: ApplicationCreateInput): Promise<Application>;
    update(id: string, tenantId: string, patch: ApplicationPatch): Promise<Application>;
    get(id: string, tenantId: string): Promise<Application>;
    list(tenantId: string, jobId?: string): Promise<Application[]>;
  };

  assessments: {
    attach(input: AssessmentResult): Promise<AssessmentResult>;
    get(id: string, tenantId: string): Promise<AssessmentResult>;
    getForApplication(applicationId: string, tenantId: string): Promise<AssessmentResult | null>;
    getForCandidate(candidateId: string, tenantId: string): Promise<AssessmentResult[]>;
    list(tenantId: string, applicationId?: string): Promise<AssessmentResult[]>;
  };
}

export type { SystemOfRecord };
