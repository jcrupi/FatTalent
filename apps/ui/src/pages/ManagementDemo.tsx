import { useEffect, useState } from 'react';

export default function ManagementDemo({ onNavigate }: { onNavigate: (v: any) => void }) {
  const [jobs, setJobs] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [assessments, setAssessments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const tenant = 'demo';

  async function loadData() {
    setLoading(true);
    const [j, a, s] = await Promise.all([
      fetch(`/api/v1/management/jobs?tenant=${tenant}`).then(r => r.json()),
      fetch(`/api/v1/management/applications?tenant=${tenant}`).then(r => r.json()),
      fetch(`/api/v1/management/assessments?tenant=${tenant}`).then(r => r.json()),
    ]);
    setJobs(j.jobs || []);
    setApplications(a.applications || []);
    setAssessments(s.assessments || []);
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  return (
    <div className="px-6 py-12">
      <button onClick={() => onNavigate('home')} className="text-sm text-slate-500 mb-6 hover:text-slate-800">← Back</button>

      <div className="text-amber-600 text-sm tracking-[3px]">TALENT MANAGEMENT • DEFAULT SoR</div>
      <h1 className="text-4xl font-semibold tracking-tight mt-1 text-slate-900">Internal Records</h1>
      <p className="text-slate-600 text-sm mt-1">Everything you see here came through <span className="font-mono text-slate-700">TalentManagementPort</span>.</p>

      <button onClick={loadData} className="mt-4 text-xs px-3 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700">Refresh</button>

      {loading && <div className="mt-8 text-slate-500">Loading…</div>}

      <div className="grid md:grid-cols-2 gap-8 mt-8">
        <div>
          <div className="uppercase text-xs tracking-widest text-slate-500 mb-3">Jobs</div>
          {jobs.map((job, i) => (
            <div key={i} className="mb-3 p-4 border border-slate-200 rounded-2xl bg-white text-sm shadow-sm">
              <div className="font-medium text-slate-900">{job.title}</div>
              <div className="text-slate-500 text-xs">{job.listingSlug} • {job.status}</div>
            </div>
          ))}
        </div>

        <div>
          <div className="uppercase text-xs tracking-widest text-slate-500 mb-3">Applications + Attached Assessments</div>
          {applications.length === 0 && <div className="text-slate-400 text-sm">No applications yet. Run the Listing demo flow.</div>}
          {applications.map((app, i) => {
            const related = assessments.find((a: any) => a.applicationId === app.id);
            return (
              <div key={i} className="mb-3 p-4 border border-slate-200 rounded-2xl bg-white text-sm shadow-sm">
                <div className="text-slate-800">Application {app.id.slice(0, 8)} — Status: {app.status}</div>
                {related && (
                  <div className="mt-2 text-emerald-600 text-xs">
                    Assessment attached: {related.overallFitScore}% {related.recommendation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-12 text-xs text-slate-400 max-w-md">
        This view uses exactly the same port that the public Listing and Assessment products use.
        Swap the implementation for a Bullhorn or Workday adapter and this page (and the entire product) continues to work.
      </div>
    </div>
  );
}
