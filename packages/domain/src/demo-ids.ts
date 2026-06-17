/** Stable demo IDs for FatTalent Mini Backend (default SoR). */

export const DEMO_TENANT = 'demo';

export const DEMO_ORG_ID = '10000000-0000-4000-8000-000000000001';

export const DEMO_JOB_IDS = {
  healthcareCloud: '10000001-0001-4001-8001-000000000001',
  dataEngineer: '10000001-0001-4001-8001-000000000002',
  pmPatient: '10000001-0001-4001-8001-000000000003',
  security: '10000001-0001-4001-8001-000000000004',
  fullstackPortal: '10000001-0001-4001-8001-000000000005',
  mlDiagnostic: '10000001-0001-4001-8001-000000000006',
  devopsRegulated: '10000001-0001-4001-8001-000000000007',
} as const;

export const DEMO_JOB_SLUGS: Record<keyof typeof DEMO_JOB_IDS, string> = {
  healthcareCloud: 'healthcare-cloud-architect',
  dataEngineer: 'senior-data-engineer-clinical',
  pmPatient: 'product-manager-patient-experience',
  security: 'security-compliance-engineer-hipaa',
  fullstackPortal: 'full-stack-engineer-provider-portal',
  mlDiagnostic: 'ml-engineer-diagnostic-imaging',
  devopsRegulated: 'devops-engineer-regulated-platforms',
};
