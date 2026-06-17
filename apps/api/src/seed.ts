import { seedDemoData } from '@fattalent/management';

console.log('Seeding FatTalent demo data (multiple listings)...');
const { jobs } = seedDemoData();

console.log(`Seeded ${jobs.length} jobs for tenant "demo":`);
jobs.forEach((job, i) => {
  console.log(`  ${i + 1}. ${job.title}  (/${job.listingSlug})`);
});

console.log('\nAll listings are served exclusively through the TalentManagementPort.');
console.log('Done.');
