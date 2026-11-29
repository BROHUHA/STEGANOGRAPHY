import { Layers, Lock, Menu, Music, Search, Unlock, X } from 'lucide-react';
import { useState } from 'react';
import { COLLAPSE_SCROLL, NAV_HEIGHT, useCurtainScroll } from './hooks/useCurtainScroll';
import { AnalysisView } from './views/AnalysisView';
import { AudioView } from './views/AudioView';
import { BatchView } from './views/BatchView';
import { DecryptView } from './views/DecryptView';
import { EncryptView } from './views/EncryptView';

type TabId = 'encrypt' | 'decrypt' | 'analyze' | 'batch' | 'audio';

const TABS: { id: TabId; code: string; label: string; icon: typeof Lock }[] = [
  { id: 'encrypt', code: '01', label: 'ENCRYPT', icon: Lock },
  { id: 'decrypt', code: '02', label: 'DECRYPT', icon: Unlock },
  { id: 'analyze', code: '03', label: 'ANALYZE', icon: Search },
  { id: 'batch', code: '04', label: 'BATCH', icon: Layers },
  { id: 'audio', code: '05', label: 'AUDIO', icon: Music },
];

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('encrypt');
  const [menuOpen, setMenuOpen] = useState(false);
  const { eased, expandedHeight, lift, mainReveal, hideMobileNav } = useCurtainScroll();

  const enterWorkspace = (tab?: TabId) => {
    if (tab) setActiveTab(tab);
    setMenuOpen(false);
    if (window.scrollY < COLLAPSE_SCROLL) {
      window.scrollTo({ top: COLLAPSE_SCROLL, behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-[#B8FF00] text-neutral-950">
      {/* GPU-composited Black Shade: moves upward on scroll and stops as 72px rounded-bottom Navbar */}
      <header
        style={{
          height: `${expandedHeight}px`,
          transform: `translate3d(0, -${lift}px, 0)`,
        }}
        className="fixed top-0 right-0 left-0 z-30 flex flex-col justify-between overflow-hidden rounded-b-[28px] bg-black px-5 pt-4 pb-4 text-white shadow-[0_24px_60px_rgba(0,0,0,0.42)] will-change-transform sm:px-10 md:rounded-b-[44px]"
      >
        {/* Top Row: counter-translated so it stays pinned at top of viewport */}
        <div
          style={{ transform: `translate3d(0, ${lift}px, 0)` }}
          className="flex h-[40px] shrink-0 items-center justify-between will-change-transform"
        >
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            style={{ opacity: eased > 0.82 ? 1 : 0 }}
            className="font-mono text-xs font-medium tracking-[0.22em] text-neutral-300 uppercase transition-opacity duration-300 hover:text-[#B8FF00]"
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

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-white transition hover:border-[#B8FF00] hover:text-[#B8FF00] md:hidden"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Bottom-Left Hero Title inside the Black Shade */}
        <div
          style={{
            opacity: Math.max(0, 1 - eased * 1.7),
            pointerEvents: eased > 0.5 ? 'none' : 'auto',
          }}
          className="pb-4 text-left sm:pb-6"
        >
          <h1 className="text-2xl font-light tracking-[0.2em] text-white uppercase sm:text-4xl sm:tracking-[0.24em] md:text-5xl">
            STEGANOGRAM
          </h1>
          <p className="mt-2 font-mono text-[11px] tracking-[0.2em] text-neutral-400 uppercase sm:text-xs">
            CLIENT-SIDE EDITION
          </p>
        </div>
      </header>

      {/* Mobile Dropdown Menu (rendered outside overflow-hidden header so it always opens cleanly) */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-4 mt-[76px] grid grid-cols-2 gap-2 rounded-2xl border border-neutral-800 bg-black p-3 shadow-2xl"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => enterWorkspace(tab.id)}
                  className={`flex min-h-[48px] items-center justify-between rounded-xl px-3.5 py-3 text-left text-xs font-semibold tracking-wider transition ${
                    active
                      ? 'bg-[#B8FF00] text-black'
                      : 'bg-neutral-950 text-neutral-300 hover:bg-neutral-900 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </span>
                  <span className="font-mono text-[10px] opacity-60">{tab.code}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Workspace Section placed BEHIND the Black Shade */}
      <main
        style={{
          paddingTop: `${COLLAPSE_SCROLL + NAV_HEIGHT + 16}px`,
          opacity: mainReveal,
          transform: `translate3d(0, ${(1 - mainReveal) * 28}px, 0)`,
          pointerEvents: eased < 0.35 ? 'none' : 'auto',
        }}
        className="relative z-10 px-4 pb-24 will-change-transform sm:px-6 md:px-10 md:pb-8"
      >
        <div className="mx-auto flex min-h-[calc(100dvh-104px)] max-w-7xl flex-col justify-center">
          {activeTab === 'encrypt' && <EncryptView />}
          {activeTab === 'decrypt' && <DecryptView />}
          {activeTab === 'analyze' && <AnalysisView />}
          {activeTab === 'batch' && <BatchView />}
          {activeTab === 'audio' && <AudioView />}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className={`fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-neutral-800 bg-black/95 text-white backdrop-blur transition-all duration-300 md:hidden ${
          hideMobileNav ? 'pointer-events-none translate-y-full opacity-0' : 'translate-y-0 opacity-100'
        }`}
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
