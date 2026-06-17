import { useState } from 'react';
import FatTalentHeader, { type FatTalentMode } from './components/FatTalentHeader';
import ListingDemo from './pages/ListingDemo';
import AdminListings from './pages/AdminListings';

export default function App() {
  const [mode, setMode] = useState<FatTalentMode>('candidate');

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <FatTalentHeader
        mode={mode}
        onModeChange={setMode}
        subtitle={mode === 'candidate' ? 'Careers • candidate view' : 'Admin • listing management'}
      />

      {mode === 'candidate' && <ListingDemo />}
      {mode === 'admin' && <AdminListings />}

      <footer className="border-t border-slate-200 mt-16 py-8 text-center text-xs text-slate-500 bg-white">
        FatTalent • Built on BREEZ (Bun · React · Elysia · Eden · Zod) •{' '}
        <code className="font-mono">TalentManagementPort</code> — FatTalent, Bullhorn, or Workday
      </footer>
    </div>
  );
}
