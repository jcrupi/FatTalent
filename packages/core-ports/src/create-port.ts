import type { SystemOfRecord, TalentManagementPort } from './talent-management.port';
import { createFatTalentManagement } from '@fattalent/management';
import { createWorkdayTalentManagement } from '@fattalent/adapter-workday';

export type TalentPortConfig = {
  systemOfRecord?: SystemOfRecord;
};

/**
 * Factory — selects configured System of Record implementation.
 * Apps must use this; never import Workday/Bullhorn SDKs directly.
 */
export function createTalentManagementPort(
  config: TalentPortConfig = {}
): TalentManagementPort {
  const sor = config.systemOfRecord ?? 'fattalent';

  switch (sor) {
    case 'workday':
      return createWorkdayTalentManagement();
    case 'bullhorn':
      throw new Error('Bullhorn adapter not yet implemented — use fattalent or workday');
    case 'fattalent':
    default:
      return createFatTalentManagement();
  }
}

export function createTalentManagementPortFromEnv(): TalentManagementPort {
  const sor = (process.env.TALENT_SOR || process.env.DEFAULT_SYSTEM_OF_RECORD || 'fattalent') as SystemOfRecord;
  return createTalentManagementPort({ systemOfRecord: sor });
}
