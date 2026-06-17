import { useEffect, useState } from 'react';

interface JobLocation {
  city?: string;
  state?: string;
  country?: string;
  remote?: boolean;
}

interface Job {
  id: string;
  listingSlug?: string;
  title: string;
  description: string;
  descriptionHtml?: string;
  location?: JobLocation;
  requiredSkills: string[];
  status: string;
  sources?: { sourceSystem: string }[];
}

const STATUSES = ['draft', 'open', 'published', 'closed', 'on_hold'] as const;

function locationToString(loc?: JobLocation): string {
  if (!loc) return '';
  if (loc.remote) return 'Remote';
  return [loc.city, loc.state, loc.country].filter(Boolean).join(', ');
}

function parseLocationString(s: string): JobLocation {
  if (!s.trim() || s.toLowerCase() === 'remote') return { remote: true };
  return { city: s.trim() };
}

function sourceSystem(job: Job): string {
  return job.sources?.[0]?.sourceSystem ?? 'fattalent';
}

export default function AdminListings() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    listingSlug: '',
    description: '',
    descriptionHtml: '',
    location: '',
    requiredSkills: '',
    status: 'open',
  });

  const tenant = 'demo';
  const selected = jobs.find(j => j.id === selectedId) ?? null;

  async function loadJobs() {
    setLoading(true);
    const res = await fetch(`/api/v1/management/jobs?tenant=${tenant}`);
    const data = await res.json();
    const list: Job[] = data.jobs || [];
    setJobs(list);
    if (list.length && !selectedId) {
      selectJob(list[0]);
    } else if (selectedId && !list.find(j => j.id === selectedId)) {
      if (list[0]) selectJob(list[0]);
    }
    setLoading(false);
  }

  function selectJob(job: Job) {
    setSelectedId(job.id);
    setForm({
      title: job.title,
      listingSlug: job.listingSlug || '',
      description: job.description,
      descriptionHtml: job.descriptionHtml || '',
      location: locationToString(job.location),
      requiredSkills: job.requiredSkills.join(', '),
      status: job.status,
    });
    setMessage(null);
  }

  async function saveJob() {
    if (!selectedId) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/v1/management/jobs/${selectedId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant,
          title: form.title,
          listingSlug: form.listingSlug,
          description: form.description,
          descriptionHtml: form.descriptionHtml,
          location: parseLocationString(form.location),
          requiredSkills: form.requiredSkills.split(',').map(r => r.trim()).filter(Boolean),
          status: form.status,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setMessage('Listing saved to FatTalent backend (TalentManagementPort).');
      await loadJobs();
      if (data.job) selectJob(data.job);
    } catch {
      setMessage('Failed to save listing.');
    } finally {
      setSaving(false);
    }
  }

  async function createJob() {
    setSaving(true);
    setMessage(null);
    try {
      const listingSlug = `new-role-${Date.now()}`;
      const res = await fetch('/api/v1/management/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant,
          title: 'New Open Role',
          listingSlug,
          description: 'Add a summary description for candidates.',
          descriptionHtml: '<h3>About the role</h3><p>Write the full job description here.</p>',
          location: { remote: true },
          requiredSkills: [],
          status: 'draft',
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      await loadJobs();
      if (data.job) selectJob(data.job);
      setMessage('New listing created as draft.');
    } catch {
      setMessage('Failed to create listing.');
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    loadJobs();
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
        <div>
          <div className="text-amber-600 text-sm tracking-[3px]">ADMIN • LISTING MANAGEMENT</div>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-900 mt-1">Manage job listings</h1>
          <p className="text-slate-600 text-sm mt-2 max-w-xl">
            Create and publish roles in the FatTalent system of record via{' '}
            <code className="font-mono text-xs bg-slate-100 px-1 rounded">TalentManagementPort</code>.
            All entities validate against <code className="font-mono text-xs bg-slate-100 px-1 rounded">@fattalent/domain</code> Zod schemas
            (see <code className="font-mono text-xs">fattalent.talent.domain.agentx.md</code>).
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadJobs}
            className="px-4 py-2 rounded-full border border-slate-200 text-sm hover:bg-slate-50"
          >
            Refresh
          </button>
          <button
            onClick={async () => {
              await fetch('/api/v1/management/reseed', { method: 'POST' });
              await loadJobs();
              setMessage('Demo listings reseeded with full descriptions.');
            }}
            className="px-4 py-2 rounded-full border border-dashed border-amber-300 text-sm text-amber-700 hover:bg-amber-50"
          >
            Reseed demo
          </button>
          <button
            onClick={createJob}
            disabled={saving}
            className="px-5 py-2 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium disabled:opacity-60"
          >
            + New listing
          </button>
        </div>
      </div>

      {message && (
        <div className="mb-6 px-4 py-3 rounded-2xl bg-emerald-50 text-emerald-800 text-sm border border-emerald-200">
          {message}
        </div>
      )}

      {loading && <div className="text-slate-500">Loading listings from FatTalent backend…</div>}

      {!loading && (
        <div className="grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2 space-y-2">
            <div className="uppercase text-xs tracking-widest text-slate-500 mb-3">
              All listings ({jobs.length})
            </div>
            {jobs.map(job => (
              <button
                key={job.id}
                type="button"
                onClick={() => selectJob(job)}
                className={`w-full text-left p-4 rounded-2xl border transition ${
                  selectedId === job.id
                    ? 'border-amber-400 bg-amber-50/50 ring-2 ring-amber-100'
                    : 'border-slate-200 bg-white hover:border-amber-200'
                }`}
              >
                <div className="font-medium text-slate-900">{job.title}</div>
                <div className="text-xs text-slate-500 mt-1">{job.listingSlug}</div>
                <div className="mt-2 flex gap-2">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    job.status === 'open' ? 'bg-emerald-100 text-emerald-700' :
                    job.status === 'draft' ? 'bg-slate-100 text-slate-600' :
                    'bg-orange-100 text-orange-700'
                  }`}>
                    {job.status}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-50 text-violet-600">
                    SoR: {sourceSystem(job)}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-3">
            {selected ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
                <div className="font-semibold text-lg text-slate-900 mb-6">Edit listing</div>

                <div className="grid gap-4">
                  <label className="grid gap-1 text-sm">
                    <span className="text-slate-500">Title</span>
                    <input
                      className="border border-slate-200 rounded-xl px-4 py-2.5"
                      value={form.title}
                      onChange={e => setForm({ ...form, title: e.target.value })}
                    />
                  </label>

                  <div className="grid md:grid-cols-2 gap-4">
                    <label className="grid gap-1 text-sm">
                      <span className="text-slate-500">Listing slug (URL)</span>
                      <input
                        className="border border-slate-200 rounded-xl px-4 py-2.5 font-mono text-sm"
                        value={form.listingSlug}
                        onChange={e => setForm({ ...form, listingSlug: e.target.value })}
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      <span className="text-slate-500">Status</span>
                      <select
                        className="border border-slate-200 rounded-xl px-4 py-2.5"
                        value={form.status}
                        onChange={e => setForm({ ...form, status: e.target.value })}
                      >
                        {STATUSES.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="grid gap-1 text-sm">
                    <span className="text-slate-500">Location</span>
                    <input
                      className="border border-slate-200 rounded-xl px-4 py-2.5"
                      value={form.location}
                      onChange={e => setForm({ ...form, location: e.target.value })}
                      placeholder="Remote or City, State"
                    />
                  </label>

                  <label className="grid gap-1 text-sm">
                    <span className="text-slate-500">Short summary (card teaser)</span>
                    <textarea
                      className="border border-slate-200 rounded-xl px-4 py-3 h-24"
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                    />
                  </label>

                  <label className="grid gap-1 text-sm">
                    <span className="text-slate-500">Full description (HTML — shown to candidates)</span>
                    <textarea
                      className="border border-slate-200 rounded-xl px-4 py-3 h-64 font-mono text-xs"
                      value={form.descriptionHtml}
                      onChange={e => setForm({ ...form, descriptionHtml: e.target.value })}
                    />
                  </label>

                  <label className="grid gap-1 text-sm">
                    <span className="text-slate-500">Required skills (comma-separated)</span>
                    <input
                      className="border border-slate-200 rounded-xl px-4 py-2.5"
                      value={form.requiredSkills}
                      onChange={e => setForm({ ...form, requiredSkills: e.target.value })}
                    />
                  </label>
                </div>

                <div className="mt-8 flex gap-3">
                  <button
                    onClick={saveJob}
                    disabled={saving}
                    className="px-8 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-medium disabled:opacity-60"
                  >
                    {saving ? 'Saving…' : 'Save to FatTalent backend'}
                  </button>
                </div>

                {form.descriptionHtml && (
                  <div className="mt-10 pt-8 border-t border-slate-100">
                    <div className="text-xs uppercase tracking-widest text-slate-400 mb-4">Candidate preview</div>
                    <div
                      className="job-description-html prose prose-slate max-w-none text-slate-600"
                      dangerouslySetInnerHTML={{ __html: form.descriptionHtml }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-400 text-sm">Select a listing to edit.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
