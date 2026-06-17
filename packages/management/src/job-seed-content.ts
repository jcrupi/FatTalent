/** Rich job copy for demo listings — served through TalentManagementPort like Bullhorn/Workday would. */

export interface JobSeedContent {
  summary: string;
  descriptionHtml: string;
  responsibilities?: string[];
}

function sections(blocks: { title: string; body: string }[]): string {
  return blocks.map(b => `<h3>${b.title}</h3>${b.body}`).join('\n');
}

export const JOB_SEED_CONTENT: Record<string, JobSeedContent> = {
  'healthcare-cloud-architect': {
    summary:
      'Lead the design and migration of secure, compliant cloud infrastructure for a growing health system. Focus on AWS, HIPAA, multi-region active-active, and modern IaC practices.',
    responsibilities: [
      'Design multi-account AWS organization structure with guardrails',
      'Lead active-active and DR strategies for critical clinical workloads',
      'Define Terraform modules and golden paths for product teams',
      'Own cloud cost visibility, tagging standards, and FinOps practices',
    ],
    descriptionHtml: sections([
      {
        title: 'About the role',
        body: `<p>Acme Health is modernizing its clinical and business platforms on AWS. As Healthcare Cloud Architect, you will set the technical direction for landing zones, network segmentation, encryption, and disaster recovery — all within a HIPAA-regulated environment.</p>
<p>You will partner with security, platform engineering, and application teams to make the cloud the default, safe place to build.</p>`,
      },
      {
        title: "What you'll do",
        body: `<ul>
<li>Design multi-account AWS organization structure with guardrails (SCPs, Config, Security Hub)</li>
<li>Lead active-active and DR strategies for critical clinical workloads</li>
<li>Define Terraform modules and golden paths for product teams</li>
<li>Own cloud cost visibility, tagging standards, and FinOps practices</li>
<li>Partner on BAA-covered vendor integrations and data residency decisions</li>
<li>Present architecture decisions to clinical IT leadership and audit stakeholders</li>
</ul>`,
      },
      {
        title: "What we're looking for",
        body: `<ul>
<li>8+ years in cloud architecture; 3+ in healthcare or other regulated industries</li>
<li>Deep AWS expertise (networking, IAM, KMS, RDS, EKS or ECS)</li>
<li>Hands-on Terraform or OpenTofu at scale</li>
<li>HIPAA / HITRUST control mapping experience</li>
<li>Strong written communication for architecture records and runbooks</li>
</ul>`,
      },
      {
        title: 'Nice to have',
        body: `<ul>
<li>AWS Solutions Architect Professional certification</li>
<li>Experience with FHIR APIs on cloud-native stacks</li>
<li>Zero-trust networking in hospital environments</li>
</ul>`,
      },
      {
        title: 'Benefits',
        body: `<ul>
<li>Remote-first with quarterly team gatherings</li>
<li>Medical, dental, vision — 100% premium for employee</li>
<li>$4,000 annual learning budget + conference travel</li>
<li>Equity participation in a mission-driven health tech org</li>
</ul>`,
      },
    ]),
  },

  'senior-data-engineer-clinical': {
    summary:
      'Build and scale the clinical data platform that powers population health, quality reporting, and real-time operational dashboards across the health system.',
    descriptionHtml: sections([
      {
        title: 'About the role',
        body: `<p>Our clinical analytics team turns raw EHR, claims, and device data into trusted datasets used by care managers, quality teams, and researchers. You will own pipeline reliability, data modeling, and the semantic layer analysts depend on.</p>`,
      },
      {
        title: "What you'll do",
        body: `<ul>
<li>Build batch and streaming pipelines from HL7/FHIR sources into a governed lakehouse</li>
<li>Implement dbt models with tests, documentation, and lineage</li>
<li>Partner with clinicians to define metrics for readmissions, length of stay, and quality measures</li>
<li>Optimize Snowflake/BigQuery costs and query performance</li>
<li>Establish data contracts with upstream application teams</li>
</ul>`,
      },
      {
        title: "What we're looking for",
        body: `<ul>
<li>5+ years data engineering in production environments</li>
<li>Expert SQL and strong Python or Scala</li>
<li>dbt + Airflow (or Dagster/Prefect) experience</li>
<li>Familiarity with HL7 v2, FHIR R4, or OMOP CDM</li>
</ul>`,
      },
      {
        title: 'Benefits',
        body: `<ul>
<li>Hybrid schedule — 2 days/week in Chicago office optional</li>
<li>Parental leave and flexible PTO</li>
<li>Home office stipend</li>
</ul>`,
      },
    ]),
  },

  'product-manager-patient-experience': {
    summary:
      'Own the roadmap for patient-facing digital properties including the patient portal, appointment scheduling, and care navigation experiences.',
    descriptionHtml: sections([
      {
        title: 'About the role',
        body: `<p>Patients interact with Acme Health through web and mobile experiences that must be simple, accessible, and trustworthy. You will define what we build next — from self-scheduling to post-discharge follow-up — and measure impact on satisfaction and access.</p>`,
      },
      {
        title: "What you'll do",
        body: `<ul>
<li>Own quarterly roadmap for patient portal and mobile companion app</li>
<li>Run discovery with patients, caregivers, and front-desk staff</li>
<li>Write PRDs with clear success metrics (NPS, conversion, time-to-book)</li>
<li>Partner with design and engineering on accessible, WCAG-compliant releases</li>
<li>Coordinate with compliance on consent, messaging, and PHI display rules</li>
</ul>`,
      },
      {
        title: "What we're looking for",
        body: `<ul>
<li>4+ years product management in B2C or patient-facing healthcare</li>
<li>Track record shipping features with measurable outcomes</li>
<li>Comfort with A/B testing and analytics (Amplitude, Mixpanel, or similar)</li>
<li>Empathy for diverse patient populations and health literacy levels</li>
</ul>`,
      },
      {
        title: 'Benefits',
        body: `<ul>
<li>Fully remote US</li>
<li>Healthcare coverage from day one</li>
<li>Annual wellness stipend</li>
</ul>`,
      },
    ]),
  },

  'security-compliance-engineer-hipaa': {
    summary:
      'Strengthen our security posture and compliance program. Lead control implementation, continuous monitoring, third-party risk, and audit readiness for HIPAA, SOC 2, and HITRUST.',
    descriptionHtml: sections([
      {
        title: 'About the role',
        body: `<p>Security and compliance are foundational to everything we ship. You will implement technical controls, automate evidence collection, and help teams pass audits without slowing delivery.</p>`,
      },
      {
        title: "What you'll do",
        body: `<ul>
<li>Implement and tune AWS security services (GuardDuty, Inspector, Macie)</li>
<li>Build SIEM detection rules and incident response playbooks</li>
<li>Map controls to HIPAA Security Rule and SOC 2 trust criteria</li>
<li>Run vendor risk reviews for SaaS with PHI access</li>
<li>Support internal and external audit cycles with automated evidence</li>
</ul>`,
      },
      {
        title: "What we're looking for",
        body: `<ul>
<li>5+ years security engineering in cloud environments</li>
<li>HIPAA and SOC 2 program experience</li>
<li>Scripting for automation (Python, Terraform)</li>
<li>Clear communicator with engineering and legal stakeholders</li>
</ul>`,
      },
      {
        title: 'Benefits',
        body: `<ul>
<li>Remote US</li>
<li>Certification reimbursement (CISSP, CCSP, etc.)</li>
<li>Security conference budget</li>
</ul>`,
      },
    ]),
  },

  'full-stack-engineer-provider-portal': {
    summary:
      'Build modern web applications that clinicians and care coordinators use every day. React frontend + Node/TypeScript services with strong emphasis on performance and accessibility.',
    descriptionHtml: sections([
      {
        title: 'About the role',
        body: `<p>The provider portal is the daily workspace for thousands of physicians and nurses. You will ship features that reduce clicks, surface the right patient context, and meet strict accessibility and performance SLAs.</p>`,
      },
      {
        title: "What you'll do",
        body: `<ul>
<li>Build React + TypeScript UI with design system components</li>
<li>Implement REST and GraphQL APIs in Node/Bun services</li>
<li>Write unit, integration, and Playwright E2E tests</li>
<li>Profile and optimize Core Web Vitals for clinical workflows</li>
<li>Participate in on-call rotation for provider-facing services</li>
</ul>`,
      },
      {
        title: "What we're looking for",
        body: `<ul>
<li>4+ years full-stack TypeScript development</li>
<li>React 18+ and modern state management patterns</li>
<li>Accessibility (WCAG 2.1 AA) built into your workflow</li>
<li>Experience in healthcare or other high-reliability domains a plus</li>
</ul>`,
      },
      {
        title: 'Benefits',
        body: `<ul>
<li>Hybrid — Boston office 2–3 days/week</li>
<li>Commuter benefits</li>
<li>Team lunch Fridays</li>
</ul>`,
      },
    ]),
  },

  'ml-engineer-diagnostic-imaging': {
    summary:
      'Develop, productionize, and monitor ML models that assist radiologists with detection and triage in X-ray, CT, and MRI. Strong focus on model validation, bias, and clinical integration.',
    descriptionHtml: sections([
      {
        title: 'About the role',
        body: `<p>AI-assisted imaging can help radiologists prioritize critical findings — when deployed responsibly. You will take models from research prototypes to monitored production services integrated with PACS and clinical workflows.</p>`,
      },
      {
        title: "What you'll do",
        body: `<ul>
<li>Train and validate computer vision models on de-identified imaging datasets</li>
<li>Build MLOps pipelines for retraining, drift detection, and rollback</li>
<li>Work with radiologists on reader studies and performance benchmarks</li>
<li>Document model cards, limitations, and subgroup performance</li>
<li>Integrate inference services with DICOM routing and HL7 result feeds</li>
</ul>`,
      },
      {
        title: "What we're looking for",
        body: `<ul>
<li>MS/PhD in CS/EE or equivalent industry experience</li>
<li>PyTorch or TensorFlow; medical imaging experience strongly preferred</li>
<li>Familiarity with FDA SaMD pathways or clinical validation a plus</li>
<li>Commitment to responsible AI and bias mitigation</li>
</ul>`,
      },
      {
        title: 'Benefits',
        body: `<ul>
<li>Remote US</li>
<li>GPU compute budget for experimentation</li>
<li>Publication and conference support</li>
</ul>`,
      },
    ]),
  },

  'devops-engineer-regulated-platforms': {
    summary:
      'Design and operate the internal developer platform and CI/CD systems used to ship software safely into HIPAA-regulated environments. Heavy emphasis on infrastructure as code, observability, and policy-as-code.',
    descriptionHtml: sections([
      {
        title: 'About the role',
        body: `<p>Product teams should deploy compliant services without a ticket queue. You will build the platform — Kubernetes clusters, GitOps pipelines, policy engines, and observability — that makes safe delivery the easy path.</p>`,
      },
      {
        title: "What you'll do",
        body: `<ul>
<li>Operate EKS/GKE clusters with GitOps (Argo CD or Flux)</li>
<li>Build golden-path templates for microservices with security baselines</li>
<li>Implement policy-as-code with OPA Gatekeeper or Kyverno</li>
<li>Standardize observability: OpenTelemetry, Prometheus, Grafana, structured logging</li>
<li>Partner with security on image scanning, SBOM, and supply chain controls</li>
</ul>`,
      },
      {
        title: "What we're looking for",
        body: `<ul>
<li>5+ years platform/DevOps engineering</li>
<li>Kubernetes in production at scale</li>
<li>Terraform for cloud infrastructure</li>
<li>CI/CD (GitHub Actions, GitLab CI) in regulated environments</li>
</ul>`,
      },
      {
        title: 'Benefits',
        body: `<ul>
<li>Remote-first</li>
<li>On-call compensation</li>
<li>Platinum-tier health benefits for you and dependents</li>
</ul>`,
      },
    ]),
  },
};

export function jobContentForSlug(slug: string, fallbackDescription: string): JobSeedContent {
  return (
    JOB_SEED_CONTENT[slug] ?? {
      summary: fallbackDescription,
      descriptionHtml: `<h3>About the role</h3><p>${fallbackDescription}</p>`,
    }
  );
}
