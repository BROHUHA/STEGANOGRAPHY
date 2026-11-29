import { Layers, Lock, Moon, Search, Sun, Unlock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StegnogramLogo } from './components/Logo';
import { AnalysisView } from './views/AnalysisView';
import { BatchView } from './views/BatchView';
import { DecryptView } from './views/DecryptView';
import { EncryptView } from './views/EncryptView';

type TabId = 'encrypt' | 'decrypt' | 'analyze' | 'batch';

const TABS: { id: TabId; code: string; label: string; shortLabel: string; icon: typeof Lock }[] = [
  { id: 'encrypt', code: '01', label: 'Encrypt', shortLabel: 'Encrypt', icon: Lock },
  { id: 'decrypt', code: '02', label: 'Decrypt', shortLabel: 'Decrypt', icon: Unlock },
  { id: 'analyze', code: '03', label: 'Steganalysis', shortLabel: 'Analyze', icon: Search },
  { id: 'batch', code: '04', label: 'Batch', shortLabel: 'Batch', icon: Layers },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('encrypt');
  const [dark, setDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#09090B' : '#FAFAFA');
  }, [dark]);

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 text-neutral-950 dark:bg-neutral-950 dark:text-neutral-50 md:flex-row">
      {/* Desktop Swiss Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950 md:flex">
        <div>
          <div className="flex items-center gap-3 border-b border-neutral-200 px-6 py-5 dark:border-neutral-800">
            <StegnogramLogo className="h-7 w-7 shrink-0" />
            <div>
              <p className="text-sm font-bold tracking-[0.12em] uppercase">Stegnogram</p>
              <p className="font-mono text-[10px] tracking-widest text-neutral-500 uppercase dark:text-neutral-400">
                Steganography Suite
              </p>
            </div>
          </div>

          <nav className="p-3">
            <p className="px-3 py-2 font-mono text-[10px] tracking-widest text-neutral-400 uppercase">
              Modules
            </p>
            <div className="space-y-0.5">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm transition ${
                      active
                        ? 'bg-neutral-950 font-semibold text-white dark:bg-neutral-100 dark:text-neutral-950'
                        : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {tab.label}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-red-500 dark:text-red-600' : 'text-neutral-400'
                      }`}
                    >
                      {tab.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        <div className="border-t border-neutral-200 p-4 dark:border-neutral-800">
          <div className="mb-3 flex items-center gap-2 px-1 font-mono text-[10px] tracking-wider text-neutral-500 uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
            On-Device • Zero Upload
          </div>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="flex w-full items-center justify-between rounded-md border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
          >
            <span>{dark ? 'Paper (Light)' : 'Ink (Dark)'}</span>
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95 md:hidden">
        <div className="flex items-center gap-2.5">
          <StegnogramLogo className="h-6 w-6" />
          <span className="text-xs font-bold tracking-[0.14em] uppercase">Stegnogram</span>
        </div>
        <button
          type="button"
          onClick={() => setDark((d) => !d)}
          className="flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 text-neutral-700 dark:border-neutral-800 dark:text-neutral-300"
          aria-label="Toggle theme"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-4 py-6 pb-24 sm:px-6 md:px-10 md:py-10 md:pb-10">
        {activeTab === 'encrypt' && <EncryptView />}
        {activeTab === 'decrypt' && <DecryptView />}
        {activeTab === 'analyze' && <AnalysisView />}
        {activeTab === 'batch' && <BatchView />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-20 grid grid-cols-4 border-t border-neutral-200 bg-white/95 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95 md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                active
                  ? 'text-neutral-950 dark:text-white'
                  : 'text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
              }`}
            >
              {active && <span className="absolute top-0 right-4 left-4 h-0.5 bg-red-600" />}
              <Icon className="h-4 w-4" />
              <span>{tab.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
