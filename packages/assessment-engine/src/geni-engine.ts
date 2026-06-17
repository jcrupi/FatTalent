import type { AssessmentResult } from '@fattalent/domain';

export interface AssessInput {
  job: {
    id: string;
    title: string;
    description?: string;
    requiredSkills?: string[];
  };
  candidate: {
    id?: string;
    name: string;
    email: string;
  };
  resume: {
    text: string;
    parsed?: unknown;
  };
  tenantId?: string;
}

export type AssessOutput = Omit<AssessmentResult, 'id' | 'sources' | 'createdAt'> & {
  createdAt?: string;
};

export async function assessCandidate(input: AssessInput): Promise<AssessOutput> {
  const now = new Date().toISOString();

  const result: AssessOutput = {
    tenantId: input.tenantId ?? 'demo',
    candidateId: input.candidate.id ?? 'pending',
    jobId: input.job.id,
    overallFitScore: 86,
    recommendation: 'strong_match',
    summary: 'Strong technical and compliance background. Gap in specific EHR platform depth is mitigable with demonstrated learning agility.',
    matchedSkills: ['AWS', 'HIPAA compliance programs', 'Infrastructure as Code', 'Terraform'],
    missingSkills: ['Epic Systems integration experience'],
    gaps: [
      {
        area: 'Domain experience',
        explanation: 'Limited exposure to large-scale health system EHR integrations',
        suggestedQuestion: 'Walk us through a Cerner-to-Epic transition in a multi-hospital system.',
      },
    ],
    evidence: [
      {
        skill: 'AWS / HIPAA',
        source: 'resume',
        evidence: 'Directed the migration of on-prem workloads to AWS for Regional Health System under a BAA, achieving 40% reduction in infrastructure cost while maintaining full compliance.',
      },
      {
        skill: 'Terraform / IaC',
        source: 'resume',
        evidence: 'Built multi-region active-active platform on AWS using Terraform and CDK. Implemented automated compliance scanning and guardrails.',
      },
    ],
    interviewQuestions: [
      'Walk us through how you would approach a Cerner-to-Epic transition in a multi-hospital system while keeping workloads on AWS.',
      'Describe a time you had to balance strict security/compliance requirements against aggressive delivery timelines.',
      'How would you structure a multi-region active-active architecture for a health system that must survive a full region outage without data loss?',
    ],
    createdAt: now,
  };

  return result;
}
