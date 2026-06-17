import type {
  Job,
  Candidate,
  Application,
  AssessmentResult,
  Organization,
  Activity,
  SystemOfRecord,
  SourceRef,
} from '@fattalent/domain';
import { jobContentForSlug } from './job-seed-content';
import {
  DEMO_ORG_ID,
  DEMO_JOB_IDS,
  DEMO_JOB_SLUGS,
  DEMO_TENANT,
} from '@fattalent/domain';

export interface Store {
  organizations: Organization[];
  jobs: Job[];
  candidates: Candidate[];
  applications: Application[];
  assessments: AssessmentResult[];
  activities: Activity[];
}

let store: Store = {
  organizations: [],
  jobs: [],
  candidates: [],
  applications: [],
  assessments: [],
  activities: [],
};

export function resetStore() {
  store = {
    organizations: [],
    jobs: [],
    candidates: [],
    applications: [],
    assessments: [],
    activities: [],
  };
}

export function getStore() {
  return store;
}

function sourceRef(
  sor: SystemOfRecord,
  entity: string,
  id: string
): SourceRef {
  const entityMap: Record<SystemOfRecord, Record<string, string>> = {
    fattalent: {
      job: 'fattalent_jobs',
      candidate: 'fattalent_candidates',
      application: 'fattalent_applications',
      assessment: 'fattalent_assessment_results',
    },
    workday: {
      job: 'Job_Requisition',
      candidate: 'Candidate',
      application: 'Candidate_Application',
      assessment: 'Assessment_Attachment',
    },
    bullhorn: {
      job: 'JobOrder',
      candidate: 'Candidate',
      application: 'JobSubmission',
      assessment: 'Note',
    },
  };
  return {
    sourceSystem: sor,
    sourceEntity: entityMap[sor][entity] ?? entity,
    sourceId: id,
  };
}

function buildJob(
  sor: SystemOfRecord,
  partial: {
    id: string;
    slugKey: keyof typeof DEMO_JOB_IDS;
    title: string;
    location?: { city?: string; state?: string; country?: string; remote?: boolean };
    employmentType?: Job['employmentType'];
    requiredSkills: string[];
    status?: Job['status'];
  }
): Job {
  const slug = DEMO_JOB_SLUGS[partial.slugKey];
  const content = jobContentForSlug(slug, partial.title);
  const wdId = `WD-${partial.id.slice(-4)}`;

  return {
    id: partial.id,
    tenantId: DEMO_TENANT,
    listingSlug: slug,
    descriptionHtml: content.descriptionHtml,
    sources: [sourceRef(sor, 'job', sor === 'workday' ? wdId : partial.id)],
    title: partial.title,
    status: partial.status ?? 'open',
    company: { id: DEMO_ORG_ID, name: 'Acme Health' },
    location: partial.location,
    employmentType: partial.employmentType ?? 'full_time',
    description: content.summary,
    responsibilities: content.responsibilities ?? [],
    requiredSkills: partial.requiredSkills,
    niceToHaveSkills: [],
    assessmentEnabled: true,
  };
}

export function seedDemoData(systemOfRecord: SystemOfRecord = 'fattalent') {
  resetStore();
  const now = new Date().toISOString();
  const sor = systemOfRecord;

  store.organizations.push({
    id: DEMO_ORG_ID,
    tenantId: DEMO_TENANT,
    name: 'Acme Health',
    domain: 'acme-health.demo',
    defaultSystemOfRecord: sor,
    branding: { primaryColor: '#7c3aed' },
    createdAt: now,
    updatedAt: now,
  });

  const jobs: Job[] = [
    buildJob(sor, {
      id: DEMO_JOB_IDS.healthcareCloud,
      slugKey: 'healthcareCloud',
      title: 'Healthcare Cloud Architect',
      location: { country: 'US', remote: true },
      requiredSkills: ['AWS', 'HIPAA', 'Terraform', 'Multi-region active-active', 'Infrastructure as Code', 'Cloud Cost Optimization'],
    }),
    buildJob(sor, {
      id: DEMO_JOB_IDS.dataEngineer,
      slugKey: 'dataEngineer',
      title: 'Senior Data Engineer - Clinical Analytics',
      location: { city: 'Chicago', state: 'IL', country: 'US', remote: false },
      requiredSkills: ['SQL', 'dbt', 'Airflow', 'Snowflake or BigQuery', 'HL7/FHIR', 'Python or Scala'],
    }),
    buildJob(sor, {
      id: DEMO_JOB_IDS.pmPatient,
      slugKey: 'pmPatient',
      title: 'Product Manager - Digital Patient Experience',
      location: { country: 'US', remote: true },
      requiredSkills: ['Product Management', 'Healthcare domain', 'Roadmapping', 'User Research', 'A/B testing'],
    }),
    buildJob(sor, {
      id: DEMO_JOB_IDS.security,
      slugKey: 'security',
      title: 'Security & Compliance Engineer (HIPAA)',
      location: { country: 'US', remote: true },
      requiredSkills: ['HIPAA', 'SOC 2', 'AWS Security', 'SIEM', 'Incident Response', 'Policy & Controls'],
    }),
    buildJob(sor, {
      id: DEMO_JOB_IDS.fullstackPortal,
      slugKey: 'fullstackPortal',
      title: 'Full Stack Engineer - Provider Portal',
      location: { city: 'Boston', state: 'MA', country: 'US', remote: false },
      requiredSkills: ['TypeScript', 'React', 'Node.js', 'REST + GraphQL', 'Accessibility (a11y)', 'Testing'],
    }),
    buildJob(sor, {
      id: DEMO_JOB_IDS.mlDiagnostic,
      slugKey: 'mlDiagnostic',
      title: 'Machine Learning Engineer - Diagnostic Imaging',
      location: { country: 'US', remote: true },
      requiredSkills: ['Python', 'PyTorch or TensorFlow', 'ML Ops', 'DICOM / medical imaging', 'Responsible AI'],
    }),
    buildJob(sor, {
      id: DEMO_JOB_IDS.devopsRegulated,
      slugKey: 'devopsRegulated',
      title: 'DevOps / Platform Engineer - Regulated Cloud',
      location: { country: 'US', remote: true },
      requiredSkills: ['Kubernetes', 'Terraform', 'GitHub Actions / Argo', 'Policy as Code', 'Observability', 'AWS or GCP'],
    }),
  ];

  store.jobs.push(...jobs);
  return { jobs, organization: store.organizations[0] };
}
