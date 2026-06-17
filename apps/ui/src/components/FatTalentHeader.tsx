export type FatTalentMode = 'candidate' | 'admin';

interface FatTalentHeaderProps {
  mode: FatTalentMode;
  onModeChange: (mode: FatTalentMode) => void;
  subtitle?: string;
}

export default function FatTalentHeader({ mode, onModeChange, subtitle }: FatTalentHeaderProps) {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-6 py-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-inner">
              <span className="text-white font-bold text-xl">F</span>
            </div>
            <div>
              <div className="font-semibold text-2xl tracking-tight text-slate-900">FatTalent</div>
              <div className="text-[10px] text-slate-500 -mt-0.5">
                {subtitle ?? 'Frontend for talent listings • backed by FatTalent SoR'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onModeChange('candidate')}
              className={`px-5 py-2 rounded-full text-sm font-medium transition ${
                mode === 'candidate'
                  ? 'bg-violet-600 text-white shadow-md shadow-violet-200'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-violet-200 hover:text-violet-700'
              }`}
            >
              Candidate
            </button>
            <button
              type="button"
              onClick={() => onModeChange('admin')}
              className={`px-5 py-2 rounded-full text-sm font-medium transition ${
                mode === 'admin'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-200'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-amber-200 hover:text-amber-700'
              }`}
            >
              Admin
            </button>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-500 max-w-3xl leading-relaxed">
          FatTalent is the <strong className="text-slate-700">candidate-facing frontend</strong> for job listings.
          All records live in the <strong className="text-slate-700">FatTalent backend</strong> — the same{' '}
          <code className="font-mono text-violet-600">TalentManagementPort</code> contract used by Bullhorn and Workday adapters.
          Listing and Assessment never know which system of record is underneath.
        </p>
      </div>
    </header>
  );
}
