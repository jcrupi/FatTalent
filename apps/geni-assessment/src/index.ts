import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { join } from 'path';

import { assessCandidate } from '@fattalent/assessment-engine';
import { DEMO_JOB_IDS } from '@fattalent/domain';

const WIDGET_JS = join(import.meta.dir, '../../widget/dist/talent-assessment.js');

/**
 * GeniAI Assessment Service
 *
 * This is the separate Geni assessment app.
 * It is responsible ONLY for running AI-powered candidate assessments.
 *
 * FatApp (Listing) embeds the widget / hands off here for the assessment step.
 * After Geni produces a result, the caller (FatApp) is responsible for attaching
 * it to the Application/Candidate record via FatApp's TalentManagementPort.
 */

const app = new Elysia({ name: 'geni-assessment' })
  .use(cors())
  .use(swagger({ path: '/docs' }))

  .get('/health', () => ({ status: 'ok', service: 'geni-assessment', time: new Date().toISOString() }))

  // CDN-style embed script (see apps/widget and fattalent.assessment.widget.agentx.md)
  .get('/talent-assessment.js', async () => {
    const file = Bun.file(WIDGET_JS);
    if (!(await file.exists())) {
      return new Response(
        'Widget bundle not found. Run: bun run --cwd apps/widget build',
        { status: 404, headers: { 'Content-Type': 'text/plain' } }
      );
    }
    return new Response(file, {
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
      },
    });
  })

  // Core assessment endpoint — this is what the widget (or FatApp) calls to run Geni.
  // Input: job context + candidate + resume.
  // Output: the canonical Geni AssessmentResult shape (evidence-backed, never inventing experience).
  .post('/api/assess', async ({ body }) => {
    const { job, candidate, resume, tenant } = body as any;

    if (!job || !candidate || !resume) {
      return { error: 'job, candidate, and resume are required' };
    }

    const result = await assessCandidate({
      job,
      candidate,
      resume,
      tenantId: (body as any).tenantId ?? (body as any).tenant ?? 'demo',
    });

    // Geni returns the pure assessment output.
    // The caller (FatApp widget host) will attach it using its own port.
    return {
      result,
      assessedBy: 'geni-assessment',
      assessedAt: new Date().toISOString(),
    };
  })

  // Simple hosted assessment page (for widget simulation / deep link from FatApp listing).
  // In a real widget this would be served from CDN or a dedicated widget host.
  // Here we provide a minimal HTML shell that the FatApp can iframe or redirect to.
  .get('/widget', ({ query }) => {
    const tenant = (query.tenant as string) || 'demo';
    const jobId = (query.jobId as string) || '';
    const jobSlug = (query.jobSlug as string) || '';
    const applicationId = (query.applicationId as string) || '';

    // This is a very simple hosted Geni assessment UI.
    // A real production version would load the real @geni/widget bundle.
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Geni Assessment</title>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>html, body { font-family: system-ui, sans-serif; background-color: #ffffff; margin: 0; }</style>
</head>
<body class="bg-white text-slate-800">
  <div class="max-w-2xl mx-auto p-8">
    <div class="flex items-center gap-3 mb-6">
      <div class="w-9 h-9 rounded-xl bg-violet-600 flex items-center justify-center font-bold text-white">G</div>
      <div>
        <div class="font-semibold text-slate-900">Geni Assessment</div>
        <div class="text-xs text-slate-500 -mt-0.5">AI-Powered Candidate Evaluation</div>
      </div>
    </div>

    <div id="geni-root">
      <div class="text-sm text-slate-600 mb-2">Assessing for job in tenant <span class="font-mono text-slate-800">${tenant}</span></div>

      <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div class="mb-4">
          <div class="text-xs uppercase tracking-widest text-slate-500">Resume</div>
          <textarea id="resume" class="w-full h-40 mt-2 bg-white border border-slate-200 rounded-xl p-4 text-sm font-mono text-slate-800 placeholder:text-slate-400" placeholder="Paste resume text here..."></textarea>
        </div>

        <button id="run-btn"
                class="w-full bg-violet-600 hover:bg-violet-700 text-white font-medium py-3 rounded-2xl">
          Run Geni Assessment
        </button>
      </div>

      <div id="result" class="hidden mt-6"></div>
    </div>
  </div>

  <script>
    const tenant = ${JSON.stringify(tenant)};
    const jobId = ${JSON.stringify(jobId)};
    const jobSlug = ${JSON.stringify(jobSlug)};
    const applicationId = ${JSON.stringify(applicationId)};

    // fatappBase is passed by the FatApp listing when it launches the widget.
    // This lets the widget save the result back to the correct FatApp instance
    // (localhost in dev, the real Fly app URL in production).
    const urlParams = new URLSearchParams(window.location.search);
    const fatappBase = urlParams.get('fatappBase') || 'http://localhost:3000';

    // In a real widget these would be resolved from the FatApp listing context or passed securely.
    // For the demo we hardcode a representative job payload that matches the seeded listings.
    const demoJob = {
      id: jobId || DEMO_JOB_IDS.healthcareCloud,
      title: 'Healthcare Cloud Architect',
      description: 'Lead the design and migration of secure, compliant cloud infrastructure for a growing health system.',
      requiredSkills: ['AWS', 'HIPAA', 'Terraform', 'Multi-region active-active', 'Infrastructure as Code']
    };

    async function runAssessment() {
      const resumeText = document.getElementById('resume').value || 'Experienced cloud architect with deep AWS and HIPAA background.';
      const btn = document.getElementById('run-btn');
      btn.disabled = true;
      btn.textContent = 'Assessing with Geni...';

      try {
        const res = await fetch('/api/assess', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId: tenant,
            job: demoJob,
            candidate: { name: 'Candidate', email: 'candidate@demo.dev' },
            resume: { text: resumeText }
          })
        });
        const data = await res.json();
        renderResult(data.result, applicationId);
      } catch (e) {
        alert('Could not reach Geni assessment service. Is apps/geni-assessment running on port 4100?');
        btn.disabled = false;
        btn.textContent = 'Run Geni Assessment';
      }
    }

    function renderResult(result, appId) {
      const container = document.getElementById('result');
      container.className = 'bg-white border border-slate-200 rounded-3xl p-6 shadow-sm';
      container.innerHTML = \`
        <div class="text-violet-600 text-sm tracking-widest">GENI ASSESSMENT COMPLETE</div>
        <div class="flex items-baseline gap-4 mt-2">
          <div class="text-6xl font-semibold tracking-tighter text-slate-900">\${result.overallFitScore}</div>
          <div class="text-2xl text-slate-700">\${result.recommendation.replace('_', ' ')}</div>
        </div>
        <p class="mt-4 text-slate-600">\${result.summary || ''}</p>

        <div class="mt-6 grid grid-cols-2 gap-6 text-sm">
          <div>
            <div class="text-slate-500 text-xs uppercase mb-1">Matched</div>
            <div>\${(result.matchedSkills || []).map(s => '<span class="inline-block mr-1 mb-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-200">' + s + '</span>').join('')}</div>
          </div>
          <div>
            <div class="text-slate-500 text-xs uppercase mb-1">Gaps / Missing</div>
            <div>\${(result.missingSkills || []).map(s => '<span class="inline-block mr-1 mb-1 px-2 py-0.5 bg-orange-50 text-orange-700 rounded border border-orange-200">' + s + '</span>').join('')}</div>
          </div>
        </div>

        <button id="save-btn"
                class="mt-6 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-3 rounded-2xl">
          Save result back to FatApp listing →
        </button>

        <div class="text-[10px] text-slate-400 mt-3 text-center">Result produced by Geni • Will be attached via FatApp's TalentManagementPort</div>
      \`;

      document.getElementById('save-btn').onclick = async () => {
        if (!appId) {
          alert('No applicationId provided — in a real flow FatApp passes the applicationId when launching the widget.');
          return;
        }
        try {
          await fetch(\`\${fatappBase}/api/v1/assessments/attach\`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tenant,
              applicationId: appId,
              result
            })
          });

          // Notify parent FatApp window (the widget host) that the result was saved.
          if (window.parent && window.parent !== window) {
            // Send to the fatappBase origin so it works across Fly apps and localhost.
            try {
              const targetOrigin = new URL(fatappBase).origin;
              window.parent.postMessage({
                type: 'geni-assessment-saved',
                applicationId: appId,
                tenant,
                result
              }, targetOrigin);
            } catch (e) {
              // Fallback
              window.parent.postMessage({ type: 'geni-assessment-saved', applicationId: appId, tenant, result }, '*');
            }
          }

          document.getElementById('save-btn').outerHTML = '<div class="mt-6 text-emerald-600 font-medium">Result saved back to your application in FatApp ✓<br><span class="text-xs text-slate-500">You can close this window.</span></div>';
        } catch (e) {
          alert('Failed to save result back to FatApp.');
        }
      };
    }

    document.getElementById('run-btn').addEventListener('click', runAssessment);
  </script>
</body>
</html>`;

    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  })

  .listen(4100);

console.log('🧠 Geni Assessment Service running on http://localhost:4100');
console.log('   Assessment API: POST http://localhost:4100/api/assess');
console.log('   Widget host page: http://localhost:4100/widget?tenant=demo&jobSlug=...&applicationId=...');
console.log('   Swagger: http://localhost:4100/docs');

export type App = typeof app;
