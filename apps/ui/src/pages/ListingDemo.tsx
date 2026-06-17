import { Fragment, useEffect, useRef, useState } from 'react';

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
}

function formatLocation(loc?: JobLocation): string {
  if (!loc) return 'Remote';
  if (loc.remote) return 'Remote';
  return [loc.city, loc.state, loc.country].filter(Boolean).join(', ') || 'On-site';
}

interface AssessmentResult {
  overallFitScore: number;
  recommendation: string;
  summary?: string;
  matchedSkills: string[];
  missingSkills: string[];
  gaps: any[];
  evidence: any[];
  interviewQuestions: string[];
  provider: string;
}

// Fly.io inspired bright, friendly, illustrated career site UX for the FatTalent job listing.
// This is the "hosted listing" experience — warm, playful, human.

export default function ListingDemo() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [loadingList, setLoadingList] = useState(true);

  const [applying, setApplying] = useState(false);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [candidate, setCandidate] = useState<any>(null);

  const [form, setForm] = useState({ name: 'Alex Rivera', email: 'alex.rivera@demo.dev', resumeText: '' });
  const [assessment, setAssessment] = useState<AssessmentResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const widgetHostRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  const tenant = 'demo';
  const WIDGET_SCRIPT_ID = 'geni-talent-assessment-script';

  const GENI_BASE = (import.meta as any).env?.VITE_GENI_BASE_URL || 'http://localhost:4100';

  const currentJob = selectedJob;
  const currentSlug = currentJob?.listingSlug;

  const [gridCols, setGridCols] = useState(3);

  useEffect(() => {
    function updateCols() {
      if (window.innerWidth >= 1024) setGridCols(3);
      else if (window.innerWidth >= 768) setGridCols(2);
      else setGridCols(1);
    }
    updateCols();
    window.addEventListener('resize', updateCols);
    return () => window.removeEventListener('resize', updateCols);
  }, []);

  function detailInsertAfterIndex(): number {
    if (!selectedJob) return -1;
    const selectedIndex = jobs.findIndex(j => j.id === selectedJob.id);
    if (selectedIndex < 0) return -1;
    if (gridCols === 1) return selectedIndex;
    const rowEnd = Math.floor(selectedIndex / gridCols) * gridCols + gridCols - 1;
    return Math.min(rowEnd, jobs.length - 1);
  }

  // Load jobs from the real FatTalent backend (TalentManagementPort)
  useEffect(() => {
    fetch(`/api/v1/public/jobs?tenant=${tenant}`)
      .then(r => r.json())
      .then(data => {
        const list: Job[] = data.jobs || [];
        setJobs(list);
        setLoadingList(false);
      })
      .catch(() => setLoadingList(false));
  }, []);

  // Load the Geni embed script once; it auto-discovers [data-geni="talent-assessment"] nodes.
  useEffect(() => {
    if (!applicationId) return;

    const existing = document.getElementById(WIDGET_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      window.GeniTalentAssessment?.scan();
      return;
    }

    const script = document.createElement('script');
    script.id = WIDGET_SCRIPT_ID;
    script.src = `${GENI_BASE}/talent-assessment.js`;
    script.async = true;
    document.body.appendChild(script);
  }, [applicationId, GENI_BASE]);

  // Host page hook when Geni saves the result back to FatApp.
  useEffect(() => {
    const host = widgetHostRef.current;
    if (!host) return;

    function onComplete() {
      setSaved(true);
      setAssessment(null);
    }

    host.addEventListener('geni-assessment-complete', onComplete);
    return () => host.removeEventListener('geni-assessment-complete', onComplete);
  }, [applicationId, currentJob?.id]);

  function selectJob(job: Job) {
    setSelectedJob(job);
    setApplicationId(null);
    setCandidate(null);
    setAssessment(null);
    setSaved(false);
    setForm({ name: 'Alex Rivera', email: 'alex.rivera@demo.dev', resumeText: '' });
  }

  useEffect(() => {
    if (!selectedJob) return;
    const t = window.setTimeout(() => {
      detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
    return () => window.clearTimeout(t);
  }, [selectedJob?.id, gridCols]);

  function renderJobDetail() {
    if (!currentJob) return null;

    return (
      <div
        ref={detailRef}
        className="col-span-full mt-2 mb-6 rounded-3xl border border-purple-200 bg-purple-50/40 p-8 md:p-10 shadow-sm scroll-mt-24"
      >
        <div className="max-w-3xl">
          <div className="uppercase text-xs tracking-[2.5px] text-purple-500 mb-1">Role details</div>
          <h2 className="text-4xl md:text-5xl font-semibold tracking-tighter text-slate-900">{currentJob.title}</h2>
          <div className="mt-1 text-xl text-purple-600">{formatLocation(currentJob.location)} • Full-time</div>

          <div className="prose prose-slate mt-4 text-[17px] text-slate-600">
            <p className="lead">{currentJob.description}</p>
          </div>

          {currentJob.descriptionHtml && (
            <div
              className="job-description-html prose prose-slate mt-8 max-w-none text-slate-600"
              dangerouslySetInnerHTML={{ __html: currentJob.descriptionHtml }}
            />
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            {currentJob.requiredSkills.map((r, i) => (
              <div key={i} className="px-4 py-1 text-sm rounded-2xl bg-white border border-purple-100 shadow-sm">{r}</div>
            ))}
          </div>

          {!applicationId && (
            <div className="mt-10 bg-white border border-purple-100 rounded-3xl p-8 shadow-sm">
              <div className="font-semibold text-xl tracking-tight mb-1">Ready to apply?</div>
              <p className="text-purple-600/70">Tell us a bit about yourself. We’ll get back to you quickly.</p>

              <form onSubmit={handleApply} className="mt-6 grid gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    className="bg-white border border-purple-200 focus:border-purple-400 rounded-2xl px-5 py-3.5 text-base placeholder:text-purple-300"
                    placeholder="Full name"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required
                  />
                  <input
                    type="email"
                    className="bg-white border border-purple-200 focus:border-purple-400 rounded-2xl px-5 py-3.5 text-base placeholder:text-purple-300"
                    placeholder="Email address"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>

                <textarea
                  className="bg-white border border-purple-200 focus:border-purple-400 rounded-3xl px-5 py-4 h-36 text-base placeholder:text-purple-300 font-mono"
                  placeholder="Paste your resume or a short note about why this role excites you (optional but loved)"
                  value={form.resumeText}
                  onChange={e => setForm({ ...form, resumeText: e.target.value })}
                />

                <button
                  type="submit"
                  disabled={applying}
                  className="mt-2 w-full md:w-auto bg-purple-600 hover:bg-purple-700 active:bg-purple-800 transition text-white text-lg font-medium px-10 py-4 rounded-3xl disabled:opacity-70 shadow-lg shadow-purple-200"
                >
                  {applying ? 'Submitting your application…' : 'Submit application'}
                </button>
              </form>
              <p className="text-xs text-purple-400 mt-4">This creates a real record in FatTalent’s system of record.</p>
            </div>
          )}

          {applicationId && currentJob && !saved && (
            <div className="mt-8">
              <div className="rounded-3xl bg-gradient-to-br from-purple-600 via-violet-600 to-purple-700 p-8 text-white shadow-2xl shadow-purple-300 mb-4">
                <div className="uppercase tracking-[3px] text-xs text-purple-200">Next step</div>
                <div className="text-3xl font-semibold tracking-tight mt-1">Let Geni get to know you.</div>
                <p className="mt-2 text-purple-100 max-w-md">
                  Our AI assessment produces real evidence and interview questions — embedded below via the Geni widget script.
                </p>
              </div>

              <div
                key={`geni-${applicationId}`}
                ref={widgetHostRef}
                data-geni="talent-assessment"
                data-tenant={tenant}
                data-job-id={currentJob.id}
                    data-job-slug={currentJob.listingSlug}
                data-application-id={applicationId}
                data-candidate-email={form.email}
                data-mode="modal"
                data-theme="light"
                data-fatapp-base={typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}
                data-geni-base={GENI_BASE}
              />
            </div>
          )}

          {applicationId && !assessment && !saved && (
            <button onClick={runAssessment} className="mt-4 text-sm text-purple-600 underline hover:text-purple-700">
              or run a quick local assessment stub
            </button>
          )}

          {assessment && (
            <div className="mt-8 rounded-3xl border border-purple-200 bg-white p-8">
              <div className="text-purple-500 text-sm tracking-widest">ASSESSMENT RESULT</div>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-7xl font-semibold tracking-tighter text-slate-900">{assessment.overallFitScore}</span>
                <span className="text-3xl text-purple-600">{assessment.recommendation.replace('_', ' ')}</span>
              </div>
              {assessment.summary && <p className="mt-3 text-lg text-slate-600">{assessment.summary}</p>}

              <button
                onClick={saveResult}
                disabled={saving || saved}
                className="mt-6 w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-8 py-3 rounded-3xl disabled:opacity-70"
              >
                {saved ? 'Saved to your application ✓' : saving ? 'Saving…' : 'Save this result to my application'}
              </button>
            </div>
          )}

          {saved && (
            <div className="mt-6 text-emerald-600 font-medium">Result attached to your application in FatTalent.</div>
          )}
        </div>
      </div>
    );
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!currentJob || !currentSlug) return;

    setApplying(true);
    try {
      const res = await fetch('/api/v1/public/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant,
          jobSlug: currentSlug,
          name: form.name,
          email: form.email,
          resumeText: form.resumeText || `Experienced professional excited about ${currentJob.title}.`,
        }),
      });
      const data = await res.json();
      setApplicationId(data.application?.id);
      setCandidate(data.candidate);
    } catch (err) {
      alert('Apply failed. Is the FatApp API running?');
    } finally {
      setApplying(false);
    }
  }

  async function runAssessment() {
    if (!currentJob || !currentSlug) return;

    const res = await fetch('/api/v1/assess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tenant,
        jobSlug: currentSlug,
        name: form.name,
        email: form.email,
        resumeText: form.resumeText || candidate?.resumeText,
      }),
    });
    const data = await res.json();
    setAssessment(data.result);
  }

  async function saveResult() {
    if (!applicationId || !assessment) return;
    setSaving(true);
    try {
      await fetch('/api/v1/assessments/attach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenant, applicationId, result: assessment }),
      });
      setSaved(true);
    } catch (e) {
      alert('Failed to attach assessment');
    } finally {
      setSaving(false);
    }
  }

  if (loadingList) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-white">
        <div className="text-violet-600 text-lg tracking-wide">Loading open roles…</div>
      </div>
    );
  }

  if (jobs.length === 0) {
    return <div className="p-12 text-center">No open positions right now.</div>;
  }

  return (
    <div className="min-h-screen bg-white text-slate-800">
      {/* Hero — Fly.io inspired: big, friendly, illustrated feel */}
      <div className="relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-6 pt-16 pb-12">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white/80 border border-purple-100 text-purple-600 text-xs tracking-[2px] mb-6 shadow-sm">
              DEMO TENANT • ACME HEALTH
            </div>

            <h1 className="text-7xl md:text-8xl font-semibold tracking-tighter leading-[0.9] text-slate-900">
              Build something<br />that matters.
            </h1>

            <p className="mt-6 text-2xl text-slate-600 max-w-lg">
              Join a small, high-trust team using AI to make recruiting faster, fairer, and more human.
            </p>

            <div className="mt-8 flex items-center gap-4">
              <a href="#roles" className="inline-flex items-center justify-center px-8 py-4 rounded-3xl bg-purple-600 hover:bg-purple-700 text-white text-lg font-medium shadow-lg shadow-purple-200 active:scale-[0.985] transition">
                Explore open roles
              </a>
              <button 
                onClick={() => {
                  const el = document.getElementById('roles');
                  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="inline-flex items-center justify-center px-6 py-4 rounded-3xl border border-purple-200 hover:bg-white text-purple-700 text-lg font-medium"
              >
                See all positions
              </button>
            </div>

            <div className="mt-6 text-sm text-purple-500/70">7 roles open right now • Fully remote friendly</div>
          </div>
        </div>

        {/* Playful illustrated scene — inspired by the Fly.io hero you showed */}
        <div className="absolute right-0 bottom-0 hidden lg:block w-[620px] h-[420px] opacity-90 pointer-events-none select-none">
          <svg viewBox="0 0 620 420" className="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Soft sky + ground layers */}
            <rect width="620" height="420" fill="#FFFFFF"/>
            
            {/* Mountains */}
            <path d="M80 280 L220 120 L360 280" fill="#D8C4FF" stroke="#BFA1F0" strokeWidth="2"/>
            <path d="M260 280 L400 90 L540 280" fill="#E8D8FF" stroke="#C7A8F5" strokeWidth="2"/>
            
            {/* Friendly hills */}
            <path d="M0 320 Q150 240 310 310 T620 290 L620 420 L0 420 Z" fill="#C8E7D8"/>
            
            {/* Path the person walks on */}
            <path d="M120 295 Q220 270 310 285 Q420 305 520 275" stroke="#F4C9A8" strokeWidth="18" strokeLinecap="round" opacity="0.6"/>
            
            {/* Trees */}
            <circle cx="95" cy="248" r="28" fill="#9ED8B8"/>
            <rect x="87" y="268" width="16" height="38" fill="#7A9C8C"/>
            
            <circle cx="175" cy="218" r="22" fill="#A8E2C5"/>
            <rect x="168" y="235" width="14" height="32" fill="#7A9C8C"/>
            
            {/* Cute little buildings */}
            <rect x="470" y="210" width="48" height="58" rx="4" fill="#FAD7E8"/>
            <polygon points="470,210 494,178 518,210" fill="#E8A8C8"/>
            <rect x="482" y="230" width="12" height="16" fill="#F8F1FF"/>
            
            <rect x="530" y="240" width="36" height="42" rx="3" fill="#D4E3F5"/>
            <polygon points="530,240 548,216 566,240" fill="#A8C4E8"/>
            
            {/* Boat on the water */}
            <path d="M40 355 L70 355 L82 372 L28 372 Z" fill="#F4C9A8"/>
            <circle cx="55" cy="340" r="6" fill="#F4C9A8"/>
            
            {/* The walking person (simple, friendly) */}
            <g>
              {/* Head */}
              <circle cx="310" cy="225" r="13" fill="#F8D5C0"/>
              {/* Body */}
              <rect x="300" y="238" width="20" height="32" rx="6" fill="#7C3AED"/>
              {/* Legs in motion */}
              <path d="M305 270 L298 295" stroke="#3F2A6B" strokeWidth="5" strokeLinecap="round"/>
              <path d="M315 270 L322 292" stroke="#3F2A6B" strokeWidth="5" strokeLinecap="round"/>
              {/* Arm swinging */}
              <path d="M302 245 L290 260" stroke="#F8D5C0" strokeWidth="5" strokeLinecap="round"/>
            </g>
            
            {/* Stars and sparkles */}
            <circle cx="480" cy="130" r="3" fill="#F8D5C0"/>
            <circle cx="145" cy="165" r="2.5" fill="#F8D5C0"/>
            <circle cx="380" cy="105" r="2" fill="#F8D5C0"/>
          </svg>
        </div>
      </div>

      {/* Roles section */}
      <div id="roles" className="max-w-6xl mx-auto px-6 pt-8 pb-20">
        <div className="flex items-end justify-between mb-6">
          <div>
            <div className="uppercase tracking-[3px] text-xs text-purple-500">Open roles</div>
            <div className="text-5xl font-semibold tracking-tighter text-slate-900">Find your place.</div>
          </div>
          <div className="text-sm text-purple-500/70 hidden md:block">Updated just now • 7 positions</div>
        </div>

        {/* Job grid — click a role to expand details directly underneath its row */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map((job, index) => {
            const isSelected = selectedJob?.id === job.id;
            const showDetailBelow = index === detailInsertAfterIndex();

            return (
              <Fragment key={job.id}>
                <div
                  onClick={() => selectJob(job)}
                  className={`group cursor-pointer rounded-3xl border p-7 transition-all bg-white hover:shadow-xl hover:-translate-y-0.5 ${
                    isSelected
                      ? 'border-purple-400 ring-4 ring-purple-100 shadow-xl'
                      : 'border-purple-100 hover:border-purple-200'
                  }`}
                >
                  <div className="font-semibold text-2xl tracking-tight leading-tight group-hover:text-purple-700 transition-colors">
                    {job.title}
                  </div>
                  <div className="mt-1.5 text-purple-500/80 text-sm font-medium">
                    {formatLocation(job.location)} • Full-time
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {job.requiredSkills.slice(0, 5).map((r, i) => (
                      <span key={i} className="text-xs px-3 py-1 rounded-2xl bg-purple-50 text-purple-600 border border-purple-100">
                        {r}
                      </span>
                    ))}
                  </div>

                  <div className="mt-6 text-sm text-purple-600 font-medium flex items-center gap-1.5">
                    {isSelected ? 'Selected' : 'View role'} <span className="transition group-hover:translate-x-0.5">→</span>
                  </div>
                </div>

                {showDetailBelow && renderJobDetail()}
              </Fragment>
            );
          })}
        </div>
      </div>

      <div className="h-16" />
    </div>
  );
}
