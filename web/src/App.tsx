import { ChevronDown, Layers, Lock, Menu, Search, Unlock, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { StegnogramLogo } from './components/Logo';
import { AnalysisView } from './views/AnalysisView';
import { BatchView } from './views/BatchView';
import { DecryptView } from './views/DecryptView';
import { EncryptView } from './views/EncryptView';

type TabId = 'encrypt' | 'decrypt' | 'analyze' | 'batch';

const TABS: { id: TabId; code: string; label: string; icon: typeof Lock }[] = [
  { id: 'encrypt', code: '01', label: 'ENCRYPT', icon: Lock },
  { id: 'decrypt', code: '02', label: 'DECRYPT', icon: Unlock },
  { id: 'analyze', code: '03', label: 'ANALYZE', icon: Search },
  { id: 'batch', code: '04', label: 'BATCH', icon: Layers },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('encrypt');
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const workspaceRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const enterWorkspace = (tab?: TabId) => {
    if (tab) setActiveTab(tab);
    setMenuOpen(false);
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Curtain lift effect: black sheet moves up slightly faster as user scrolls down
  const curtainLift = Math.min(scrollY * 0.25, 120);
  const showStickyNav = scrollY > 360;

  return (
    <div className="min-h-screen bg-[#B8FF00] text-neutral-950">
      {/* Top Hero Stage: Black Curtain over Acid Lime */}
      <section className="relative z-20 flex min-h-[92vh] flex-col justify-between">
        {/* Black Curtain Sheet */}
        <div
          style={{ transform: `translateY(-${curtainLift}px)` }}
          className="relative flex min-h-[60vh] flex-col justify-between rounded-b-[36px] bg-black px-5 pt-6 pb-10 text-white shadow-[0_32px_70px_rgba(0,0,0,0.45)] transition-transform duration-75 will-change-transform sm:px-10 sm:pt-8 sm:pb-12 md:min-h-[64vh] md:rounded-b-[52px]"
        >
          {/* Curtain Header */}
          <header className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-3 text-white transition hover:opacity-80"
            >
              <StegnogramLogo className="h-7 w-7" />
              <span className="hidden font-mono text-xs tracking-[0.22em] text-neutral-400 uppercase sm:inline">
                Stegnogram
              </span>
            </button>

            <div className="flex items-center gap-6">
              <nav className="hidden items-center gap-7 md:flex">
                {TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => enterWorkspace(tab.id)}
                      className={`relative pb-1.5 text-xs font-medium tracking-[0.18em] transition ${
                        active ? 'text-white' : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                      {active && (
                        <span className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#B8FF00]" />
                      )}
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-white transition hover:border-[#B8FF00] hover:text-[#B8FF00]"
                aria-label="Open module menu"
              >
                {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </header>

          {/* Expandable Quick Drawer inside Curtain */}
          {menuOpen && (
            <div className="my-6 grid grid-cols-2 gap-2 rounded-2xl border border-neutral-800 bg-neutral-950 p-3 sm:grid-cols-4">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => enterWorkspace(tab.id)}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-left text-xs font-semibold tracking-wider transition ${
                      active
                        ? 'bg-[#B8FF00] text-black'
                        : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </span>
                    <span className="font-mono text-[10px] opacity-60">{tab.code}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Curtain Bottom-Left Title (matches reference layout) */}
          <div className="mt-16 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-light tracking-[0.28em] text-white uppercase sm:text-4xl md:text-5xl">
                S T E G A N O G R A M
              </h1>
              <p className="mt-2.5 font-mono text-[11px] tracking-[0.24em] text-neutral-400 uppercase sm:text-xs">
                CLIENT-SIDE EDITION • ZERO-UPLOAD AES + LSB
              </p>
            </div>

            <button
              type="button"
              onClick={() => enterWorkspace()}
              className="inline-flex w-fit items-center gap-2 rounded-full border border-neutral-800 bg-neutral-950 px-5 py-2.5 font-mono text-[11px] tracking-[0.18em] text-[#B8FF00] uppercase transition hover:border-[#B8FF00] hover:bg-[#B8FF00] hover:text-black"
            >
              Enter Workspace
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Scroll Cue on Acid Lime Backdrop */}
        <div className="flex flex-1 flex-col items-center justify-center py-8">
          <button
            type="button"
            onClick={() => enterWorkspace()}
            aria-label="Scroll down to workspace"
            className="animate-scroll-cue group flex flex-col items-center gap-2 text-black/80 transition hover:text-black"
          >
            <div className="flex h-10 w-6 items-start justify-center rounded-full border-2 border-black/70 p-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-black" />
            </div>
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Sticky Compact Bar (appears after black sheet scrolls up) */}
      <div
        className={`fixed top-0 right-0 left-0 z-30 border-b border-black/15 bg-black/95 px-4 py-3 text-white backdrop-blur transition-all duration-300 sm:px-8 ${
          showStickyNav ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-full opacity-0'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 text-white hover:opacity-80"
          >
            <StegnogramLogo className="h-6 w-6" />
            <span className="font-mono text-xs tracking-[0.2em] uppercase">Stegnogram</span>
          </button>

          <nav className="hidden items-center gap-6 md:flex">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative pb-1 text-xs font-medium tracking-[0.16em] transition ${
                    active ? 'text-[#B8FF00]' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                  {active && <span className="absolute right-0 bottom-0 left-0 h-[2px] bg-[#B8FF00]" />}
                </button>
              );
            })}
          </nav>

          <span className="font-mono text-[10px] tracking-widest text-neutral-400 uppercase">
            ON-DEVICE
          </span>
        </div>
      </div>

      {/* Main Revealed Workspace Section (behind/below black sheet) */}
      <main
        ref={workspaceRef}
        id="workspace"
        className="relative z-10 min-h-screen bg-[#B8FF00] px-4 pt-12 pb-28 sm:px-8 md:pt-20 md:pb-20"
      >
        <div className="mx-auto max-w-6xl">
          {/* Workspace Module Switcher Pill Bar */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-black/15 pb-5">
            <div className="flex flex-wrap gap-2">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold tracking-wider uppercase transition ${
                      active
                        ? 'bg-black text-[#B8FF00]'
                        : 'border border-black/20 bg-black/5 text-black hover:bg-black/10'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <span className="font-mono text-[11px] font-semibold tracking-widest text-black/70 uppercase">
              100% Client-Side • Lossless PNG
            </span>
          </div>

          {activeTab === 'encrypt' && <EncryptView />}
          {activeTab === 'decrypt' && <DecryptView />}
          {activeTab === 'analyze' && <AnalysisView />}
          {activeTab === 'batch' && <BatchView />}
        </div>
      </main>

      {/* Mobile Bottom Navigation (when scrolled into workspace) */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-4 border-t border-neutral-800 bg-black/95 text-white backdrop-blur md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => enterWorkspace(tab.id)}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 text-[10px] font-semibold tracking-wider uppercase transition ${
                active ? 'text-[#B8FF00]' : 'text-neutral-400'
              }`}
            >
              {active && <span className="absolute top-0 right-4 left-4 h-0.5 bg-[#B8FF00]" />}
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
