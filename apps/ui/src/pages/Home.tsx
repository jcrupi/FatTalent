import type { View } from '../App';

interface HomeProps {
  onNavigate: (view: View) => void;
}

export default function Home({ onNavigate }: HomeProps) {
  return (
    <div className="px-6 pt-16 pb-24">
      <div className="max-w-3xl">
        <div className="inline-block px-3 py-1 rounded-full bg-violet-50 text-violet-600 text-xs tracking-[2px] mb-4">DEMO</div>
        <h1 className="text-6xl font-semibold tracking-tighter leading-none text-slate-900">
          The modern AI<br />talent platform.
        </h1>
        <p className="mt-6 text-xl text-slate-600 max-w-md">
          Publish jobs. Evaluate candidates with evidence. Manage everything — or plug in Bullhorn or Workday.
        </p>
        <p className="mt-3 text-sm text-slate-500">
          The three products below are completely decoupled from the system of record.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mt-12">
        <div 
          onClick={() => onNavigate('listing')}
          className="giant-card group cursor-pointer bg-gradient-to-br from-purple-600 via-violet-600 to-purple-700 border border-purple-400 rounded-3xl p-8 flex flex-col text-white hover:brightness-105 transition-all"
        >
          <div className="flex-1">
            <div className="text-purple-200 text-sm tracking-widest">PRODUCT 01</div>
            <div className="mt-3 text-4xl font-semibold tracking-tight">Talent Listing</div>
            <div className="mt-6 text-purple-100 space-y-1 text-[15px]">
              <div>Beautiful hosted career pages</div>
              <div>Capture applications</div>
              <div>Launch Geni assessments</div>
              <div className="pt-2 text-xs text-purple-200/70">Hosted • Embedded • Widget handoff</div>
            </div>
          </div>
          <div className="mt-8 inline-flex items-center gap-2 text-sm font-medium group-hover:gap-3 transition-all">
            Open Listing (Fly.io style) <span className="text-lg">→</span>
          </div>
        </div>

        <div 
          onClick={() => onNavigate('assessment')}
          className="giant-card group cursor-pointer bg-white border border-slate-200 rounded-3xl p-8 flex flex-col hover:border-violet-300 hover:shadow-lg transition-all"
        >
          <div className="flex-1">
            <div className="text-violet-600 text-sm tracking-widest">PRODUCT 02</div>
            <div className="mt-3 text-4xl font-semibold tracking-tight text-slate-900">Talent Assessment</div>
            <div className="mt-6 text-slate-600 space-y-1 text-[15px]">
              <div>Fit scoring</div>
              <div>Gap analysis</div>
              <div>Interview questions</div>
              <div className="pt-2 text-xs text-slate-400">Powered by Geni • Evidence-backed</div>
            </div>
          </div>
          <div className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-slate-700 group-hover:gap-3 transition-all">
            Open Assessment Demo <span className="text-lg">→</span>
          </div>
        </div>

        <div 
          onClick={() => onNavigate('management')}
          className="giant-card group cursor-pointer bg-white border border-slate-200 rounded-3xl p-8 flex flex-col hover:border-amber-300 hover:shadow-lg transition-all"
        >
          <div className="flex-1">
            <div className="text-amber-600 text-sm tracking-widest">PRODUCT 03</div>
            <div className="mt-3 text-4xl font-semibold tracking-tight text-slate-900">Talent Management</div>
            <div className="mt-6 text-slate-600 space-y-1 text-[15px]">
              <div>Jobs</div>
              <div>Candidates</div>
              <div>Applications</div>
              <div>Assessment Results</div>
              <div className="pt-2 text-xs text-slate-400">The mini Bullhorn • Default SoR</div>
            </div>
          </div>
          <div className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-slate-700 group-hover:gap-3 transition-all">
            Open Management <span className="text-lg">→</span>
          </div>
        </div>
      </div>

      <div className="mt-16 max-w-2xl text-sm text-slate-500 border-l-2 border-slate-200 pl-5">
        <strong className="text-slate-700">The important rule:</strong> FatTalent Management is a lightweight built-in system of record. 
        Bullhorn and Workday are alternative implementations of the same <code>TalentManagementPort</code>. 
        Listing and Assessment never know which system of record is underneath.
      </div>
    </div>
  );
}
