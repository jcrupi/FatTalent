import { z } from 'zod';

// ─── fattalent.talent.domain.agentx.md ───────────────────────────────────────

export const SystemOfRecord = z.enum(['fattalent', 'workday', 'bullhorn']);
export type SystemOfRecord = z.infer<typeof SystemOfRecord>;

export const SourceRefSchema = z.object({
  sourceSystem: SystemOfRecord,
  sourceEntity: z.string(),
  sourceId: z.string(),
});
export type SourceRef = z.infer<typeof SourceRefSchema>;

export const LocationSchema = z.object({
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  remote: z.boolean().optional(),
});

export const TalentPersonSchema = z.object({
  id: z.string(),
  tenantId: z.string().optional(),
  sources: z.array(SourceRefSchema).default([]),
  fullName: z.string(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  type: z.enum(['candidate', 'worker', 'contact', 'prospect']).default('candidate'),
  title: z.string().optional(),
  status: z.string().optional(),
  location: LocationSchema.optional(),
  skills: z.array(z.string()).default([]),
});
export type TalentPerson = z.infer<typeof TalentPersonSchema>;

export const CandidateSchema = TalentPersonSchema.extend({
  type: z.literal('candidate'),
  candidateStatus: z.string().optional(),
  stage: z.string().optional(),
  disposition: z.string().optional(),
  resumeText: z.string().optional(),
  resumeFileUrl: z.string().optional(),
  linkedinUrl: z.string().optional(),
  yearsExperience: z.number().optional(),
});
export type Candidate = z.infer<typeof CandidateSchema>;

export const WorkerSchema = TalentPersonSchema.extend({
  type: z.literal('worker'),
  employeeId: z.string().optional(),
  workerStatus: z.enum(['active', 'inactive', 'terminated', 'leave', 'unknown']).default('unknown'),
  employment: z.object({
    hireDate: z.string().optional(),
    terminationDate: z.string().optional(),
    workerType: z.string().optional(),
    timeType: z.string().optional(),
  }).optional(),
  manager: z.object({ id: z.string(), name: z.string() }).optional(),
  organization: z.object({ id: z.string(), name: z.string() }).optional(),
});
export type Worker = z.infer<typeof WorkerSchema>;

export const JobStatus = z.enum(['draft', 'published', 'open', 'closed', 'filled', 'on_hold']);
export type JobStatus = z.infer<typeof JobStatus>;

export const EmploymentType = z.enum([
  'full_time', 'contract', 'contract_to_hire', 'part_time', 'temporary',
]);

export const JobSchema = z.object({
  id: z.string(),
  tenantId: z.string().optional(),
  listingSlug: z.string().optional(),
  descriptionHtml: z.string().optional(),
  sources: z.array(SourceRefSchema).default([]),
  title: z.string(),
  status: JobStatus.default('open'),
  company: z.object({
    id: z.string().optional(),
    name: z.string(),
  }).optional(),
  location: LocationSchema.extend({ remote: z.boolean().default(false) }).optional(),
  employmentType: EmploymentType.optional(),
  description: z.string(),
  responsibilities: z.array(z.string()).default([]),
  requiredSkills: z.array(z.string()).default([]),
  niceToHaveSkills: z.array(z.string()).default([]),
  minYearsExperience: z.number().optional(),
  assessmentEnabled: z.boolean().default(true),
});
export type Job = z.infer<typeof JobSchema>;

export const ApplicationStatus = z.enum([
  'submitted', 'assessment_completed', 'reviewed', 'advanced', 'rejected', 'hired',
]);

export const ApplicationSchema = z.object({
  id: z.string(),
  tenantId: z.string().optional(),
  sources: z.array(SourceRefSchema).default([]),
  candidateId: z.string(),
  jobId: z.string(),
  status: ApplicationStatus.default('submitted'),
  stage: z.string().optional(),
  sourceUrl: z.string().optional(),
  sourceWidget: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Application = z.infer<typeof ApplicationSchema>;

export const Recommendation = z.enum([
  'strong_match', 'possible_match', 'weak_match', 'not_recommended',
]);

export const AssessmentEvidenceSchema = z.object({
  skill: z.string(),
  source: z.enum(['resume', 'profile', 'application', 'job', 'assessment']),
  evidence: z.string(),
});

export const AssessmentGapSchema = z.object({
  area: z.string(),
  explanation: z.string(),
  suggestedQuestion: z.string().optional(),
});

export const AssessmentResultSchema = z.object({
  id: z.string(),
  tenantId: z.string().optional(),
  sources: z.array(SourceRefSchema).default([]),
  candidateId: z.string(),
  applicationId: z.string().optional(),
  jobId: z.string(),
  overallFitScore: z.number().min(0).max(100),
  recommendation: Recommendation,
  summary: z.string(),
  matchedSkills: z.array(z.string()).default([]),
  missingSkills: z.array(z.string()).default([]),
  evidence: z.array(AssessmentEvidenceSchema).default([]),
  gaps: z.array(AssessmentGapSchema).default([]),
  interviewQuestions: z.array(z.string()).default([]),
  createdAt: z.string(),
});
export type AssessmentResult = z.infer<typeof AssessmentResultSchema>;

export const TalentProfileSchema = z.object({
  id: z.string(),
  personId: z.string(),
  skills: z.array(z.object({
    name: z.string(),
    level: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).optional(),
    years: z.number().optional(),
    source: z.string().optional(),
  })).default([]),
  careerInterests: z.array(z.string()).default([]),
  goals: z.array(z.string()).default([]),
  strengths: z.array(z.string()).default([]),
  risks: z.array(z.string()).default([]),
  latestAssessmentId: z.string().optional(),
});
export type TalentProfile = z.infer<typeof TalentProfileSchema>;

export const OrganizationSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  name: z.string(),
  domain: z.string().optional(),
  defaultSystemOfRecord: SystemOfRecord.default('fattalent'),
  branding: z.object({
    logoUrl: z.string().url().optional(),
    primaryColor: z.string().optional(),
  }).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Organization = z.infer<typeof OrganizationSchema>;

export const ActivitySchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  entityType: z.enum(['job', 'candidate', 'application', 'assessment', 'organization']),
  entityId: z.string(),
  type: z.string(),
  payload: z.record(z.unknown()).optional(),
  at: z.string(),
});
export type Activity = z.infer<typeof ActivitySchema>;

export const NoteSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  entityType: z.enum(['job', 'candidate', 'application', 'assessment', 'organization']),
  entityId: z.string(),
  body: z.string().min(1),
  author: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Note = z.infer<typeof NoteSchema>;

// ─── Port search & input schemas ─────────────────────────────────────────────

export const JobSearchCriteriaSchema = z.object({
  tenantId: z.string(),
  status: JobStatus.optional(),
  query: z.string().optional(),
  limit: z.number().int().positive().optional(),
  offset: z.number().int().nonnegative().optional(),
});
export type JobSearchCriteria = z.infer<typeof JobSearchCriteriaSchema>;

export const CandidateSearchCriteriaSchema = z.object({
  tenantId: z.string(),
  query: z.string().optional(),
  limit: z.number().int().positive().optional(),
  offset: z.number().int().nonnegative().optional(),
});
export type CandidateSearchCriteria = z.infer<typeof CandidateSearchCriteriaSchema>;

export const JobCreateInputSchema = JobSchema.omit({ id: true, sources: true }).partial({
  status: true,
  requiredSkills: true,
  responsibilities: true,
  niceToHaveSkills: true,
  assessmentEnabled: true,
});
export type JobCreateInput = z.infer<typeof JobCreateInputSchema>;

export const JobPatchSchema = JobCreateInputSchema.partial();
export type JobPatch = z.infer<typeof JobPatchSchema>;

export const CandidateCreateInputSchema = CandidateSchema.omit({ id: true, sources: true, type: true }).extend({
  type: z.literal('candidate').optional(),
});
export type CandidateCreateInput = z.infer<typeof CandidateCreateInputSchema>;

export const CandidatePatchSchema = CandidateCreateInputSchema.partial();
export type CandidatePatch = z.infer<typeof CandidatePatchSchema>;

export const ApplicationCreateInputSchema = ApplicationSchema.omit({
  id: true,
  sources: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  status: true,
  sourceWidget: true,
});
export type ApplicationCreateInput = z.infer<typeof ApplicationCreateInputSchema>;

export const ApplicationPatchSchema = ApplicationCreateInputSchema.partial();
export type ApplicationPatch = z.infer<typeof ApplicationPatchSchema>;

export const PublicApplyInputSchema = z.object({
  tenantId: z.string().default('demo'),
  jobSlug: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  resumeText: z.string().optional(),
});
export type PublicApplyInput = z.infer<typeof PublicApplyInputSchema>;

export const AttachAssessmentRequestSchema = z.object({
  tenantId: z.string().default('demo'),
  applicationId: z.string(),
  result: AssessmentResultSchema.omit({ id: true, sources: true, createdAt: true }).partial({
    applicationId: true,
  }),
});
export type AttachAssessmentRequest = z.infer<typeof AttachAssessmentRequestSchema>;

// ─── Domain events (playbook) ────────────────────────────────────────────────

export const TALENT_EVENTS = [
  'talent.job.created',
  'talent.job.published',
  'talent.application.submitted',
  'talent.assessment.requested',
  'talent.assessment.completed',
  'talent.assessment.attached',
  'talent.candidate.created',
  'talent.application.created',
] as const;
