import { useState } from 'react';

export default function AssessmentDemo({ onNavigate }: { onNavigate: (v: any) => void }) {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function runDemoAssessment() {
    setLoading(true);
    const res = await fetch('/api/v1/assess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tenant: 'demo',
        jobSlug: 'healthcare-cloud-architect',
        name: 'Alex Rivera',
        email: 'alex@demo.dev',
        resumeText: 'Senior Cloud Engineer with 8 years experience leading HIPAA-compliant AWS migrations for health systems. Strong Terraform and multi-region architecture background.',
      }),
    });
    const data = await res.json();
    setResult(data.result);
    setLoading(false);
  }

  return (
    <div className="px-6 py-12 max-w-3xl">
      <button onClick={() => onNavigate('home')} className="text-sm text-slate-500 hover:text-slate-800 mb-6">← Back</button>

      <div className="text-violet-600 text-sm tracking-[3px]">STANDALONE ASSESSMENT</div>
      <h1 className="text-4xl font-semibold tracking-tight mt-2 text-slate-900">Run Geni Assessment directly</h1>
      <p className="text-slate-600 mt-2">This is the same engine used by the widget and the listing flow.</p>

      <button
        onClick={runDemoAssessment}
        disabled={loading}
        className="mt-8 bg-violet-600 text-white px-8 py-3 rounded-2xl font-medium disabled:opacity-50 hover:bg-violet-700 transition"
      >
        {loading ? 'Assessing…' : 'Run Assessment on Healthcare Cloud Architect'}
      </button>

      {result && (
        <div className="mt-10 result-card bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
          <div className="flex items-baseline gap-4">
            <div className="text-7xl font-semibold tracking-tighter text-slate-900">{result.overallFitScore}</div>
            <div className="text-2xl text-slate-700">{result.recommendation.replace('_', ' ')}</div>
          </div>
          <p className="mt-6 text-slate-600">{result.summary}</p>

          <div className="mt-8">
            <div className="text-sm text-slate-500 mb-2">Interview Questions</div>
            <ul className="list-disc pl-5 text-sm space-y-1 text-slate-700">
              {result.interviewQuestions?.map((q: string, i: number) => <li key={i}>{q}</li>)}
            </ul>
          </div>
        </div>
      )}

      <div className="text-[11px] text-slate-400 mt-8">All results are produced according to the Geni prompt contract: evidence-backed, never inventing experience.</div>
    </div>
  );
}
