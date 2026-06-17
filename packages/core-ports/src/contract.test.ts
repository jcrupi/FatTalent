import type { TalentManagementPort } from './talent-management.port';

export function assertPortShape(port: TalentManagementPort) {
  return {
    systemOfRecord: port.systemOfRecord,
    hasOrgGet: typeof port.organization.get === 'function',
    hasJobsGet: typeof port.jobs.get === 'function',
    hasJobsSearch: typeof port.jobs.search === 'function',
    hasJobsCreate: typeof port.jobs.create === 'function',
    hasJobsUpdate: typeof port.jobs.update === 'function',
    hasCandidatesCreate: typeof port.candidates.create === 'function',
    hasApplicationsCreate: typeof port.applications.create === 'function',
    hasAssessmentsAttach: typeof port.assessments.attach === 'function',
    hasAssessmentsGetForApplication: typeof port.assessments.getForApplication === 'function',
  };
}
