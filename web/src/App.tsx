import { Layers, Lock, Moon, Search, Shield, Sun, Unlock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AnalysisView } from './views/AnalysisView';
import { BatchView } from './views/BatchView';
import { DecryptView } from './views/DecryptView';
import { EncryptView } from './views/EncryptView';

type TabId = 'encrypt' | 'decrypt' | 'analyze' | 'batch';

const TABS: { id: TabId; label: string; shortLabel: string; icon: typeof Lock }[] = [
  { id: 'encrypt', label: 'Encrypt Message', shortLabel: 'Encrypt', icon: Lock },
  { id: 'decrypt', label: 'Decrypt Message', shortLabel: 'Decrypt', icon: Unlock },
  { id: 'analyze', label: 'Steganalysis', shortLabel: 'Analyze', icon: Search },
  { id: 'batch', label: 'Batch Processing', shortLabel: 'Batch', icon: Layers },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('encrypt');
  const [dark, setDark] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/50 md:flex">
        <div className="mb-8 flex items-center gap-3 px-2 pt-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-500">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">Steganography Pro</p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">v4.0 • Cross-Platform</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-500'
                    : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800/60'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setDark((d) => !d)}
          className="flex items-center justify-between rounded-xl border border-zinc-200 px-3.5 py-2.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800/60"
        >
          <span>{dark ? 'Dark Mode' : 'Light Mode'}</span>
          {dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </aside>

      {/* Mobile Top Bar */}
      <header className="flex items-center justify-between border-b border-zinc-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80 md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-500">
            <Shield className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold">Steganography Pro</span>
        </div>
        <button
          type="button"
          onClick={() => setDark((d) => !d)}
          className="rounded-lg border border-zinc-200 p-2 text-zinc-600 dark:border-zinc-800 dark:text-zinc-300"
          aria-label="Toggle theme"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-8">
        {activeTab === 'encrypt' && <EncryptView />}
        {activeTab === 'decrypt' && <DecryptView />}
        {activeTab === 'analyze' && <AnalysisView />}
        {activeTab === 'batch' && <BatchView />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed right-0 bottom-0 left-0 z-20 grid grid-cols-4 border-t border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95 md:hidden">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                active ? 'text-cyan-500' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.shortLabel}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
