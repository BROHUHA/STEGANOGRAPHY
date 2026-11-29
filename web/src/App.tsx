import { ChevronDown, Layers, Lock, Menu, Search, Unlock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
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

const COLLAPSE_SCROLL = 280;
const NAV_HEIGHT = 72;

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('encrypt');
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [viewportH, setViewportH] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 800
  );

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    const onResize = () => setViewportH(window.innerHeight);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const progress = Math.min(1, Math.max(0, scrollY / COLLAPSE_SCROLL));
  const expandedHeight = Math.max(360, viewportH * 0.64);
  const currentHeight = expandedHeight - progress * (expandedHeight - NAV_HEIGHT);

  const enterWorkspace = (tab?: TabId) => {
    if (tab) setActiveTab(tab);
    setMenuOpen(false);
    if (window.scrollY < COLLAPSE_SCROLL) {
      window.scrollTo({ top: COLLAPSE_SCROLL, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-[140vh] bg-[#B8FF00] text-neutral-950">
      {/* Fixed Black Shade that moves upward on scroll and stops as the rounded-bottom Navbar */}
      <header
        style={{ height: `${currentHeight}px` }}
        className="fixed top-0 right-0 left-0 z-30 flex flex-col justify-between overflow-hidden rounded-b-[28px] bg-black px-5 pt-4 pb-4 text-white shadow-[0_24px_60px_rgba(0,0,0,0.42)] sm:px-10 md:rounded-b-[44px]"
      >
        {/* Top Row: Navbar Links (always pinned at top of the black shade) */}
        <div className="flex h-[40px] shrink-0 items-center justify-between">
          {/* Left side kept clean; subtle back-to-top dot when collapsed */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            style={{ opacity: progress > 0.85 ? 1 : 0 }}
            className="font-mono text-xs font-medium tracking-[0.22em] text-neutral-300 uppercase transition-opacity hover:text-[#B8FF00]"
          >
            STEGANOGRAM
          </button>

          <div className="flex items-center gap-6">
            <nav className="hidden items-center gap-8 md:flex">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => enterWorkspace(tab.id)}
                    className={`relative pb-1 text-xs font-medium tracking-[0.18em] transition ${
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

            {/* Menu button: mobile only */}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-white transition hover:border-[#B8FF00] hover:text-[#B8FF00] md:hidden"
              aria-label="Open module menu"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Quick Drawer */}
        {menuOpen && (
          <div className="my-3 grid grid-cols-2 gap-2 rounded-2xl border border-neutral-800 bg-neutral-950 p-2.5 md:hidden">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => enterWorkspace(tab.id)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold tracking-wider transition ${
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

        {/* Bottom-Left Hero Title inside the Black Shade (fades out as shade collapses into navbar) */}
        <div
          style={{
            opacity: Math.max(0, 1 - progress * 1.8),
            pointerEvents: progress > 0.5 ? 'none' : 'auto',
          }}
          className="pb-4 text-left sm:pb-6"
        >
          <h1 className="text-2xl font-light tracking-[0.2em] text-white uppercase sm:text-4xl sm:tracking-[0.24em] md:text-5xl">
            STEGANOGRAM
          </h1>
          <p className="mt-2 font-mono text-[11px] tracking-[0.2em] text-neutral-400 uppercase sm:text-xs">
            CLIENT-SIDE EDITION • ZERO-UPLOAD AES + LSB
          </p>
        </div>
      </header>

      {/* Scroll Cue visible below the Black Shade at scrollY = 0 */}
      <div
        style={{
          opacity: Math.max(0, 1 - progress * 2.2),
          pointerEvents: progress > 0.4 ? 'none' : 'auto',
        }}
        className="fixed right-0 bottom-20 left-0 z-20 flex justify-center md:bottom-12"
      >
        <button
          type="button"
          onClick={() => enterWorkspace()}
          aria-label="Scroll down to workspace"
          className="animate-scroll-cue flex flex-col items-center gap-1.5 text-black/80 transition hover:text-black"
        >
          <div className="flex h-10 w-6 items-start justify-center rounded-full border-2 border-black/75 p-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-black" />
          </div>
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {/* Main Workspace Section placed BEHIND the Black Shade, revealed as shade moves upward */}
      <main
        style={{
          paddingTop: `${COLLAPSE_SCROLL + NAV_HEIGHT + 28}px`,
          opacity: Math.min(1, Math.max(0, (progress - 0.15) / 0.85)),
          pointerEvents: progress < 0.35 ? 'none' : 'auto',
        }}
        className="relative z-10 px-4 pb-28 sm:px-8 md:pb-20"
      >
        <div className="mx-auto max-w-6xl">
          {activeTab === 'encrypt' && <EncryptView />}
          {activeTab === 'decrypt' && <DecryptView />}
          {activeTab === 'analyze' && <AnalysisView />}
          {activeTab === 'batch' && <BatchView />}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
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
