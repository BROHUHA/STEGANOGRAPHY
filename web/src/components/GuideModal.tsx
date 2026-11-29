import { HelpCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface GuideStep {
  step: string;
  title: string;
  detail: string;
}

interface GuideButtonProps {
  code: string;
  title: string;
  summary: string;
  steps: GuideStep[];
  note?: string;
}

export function GuideButton({ code, title, summary, steps, note }: GuideButtonProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-black/25 bg-black/5 px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-widest text-black transition hover:border-black hover:bg-black hover:text-[#B8FF00] tabular-nums"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        <span>{code} / GUIDE</span>
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[84dvh] w-full max-w-2xl flex-col rounded-t-3xl border border-neutral-800 bg-black text-white shadow-2xl sm:max-h-[86dvh] sm:rounded-2xl"
          >
            {/* Mobile Sheet Handle */}
            <div className="flex justify-center pt-3 sm:hidden">
              <span className="h-1 w-10 rounded-full bg-neutral-700" />
            </div>

            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-neutral-800 px-5 pt-4 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4">
              <div>
                <p className="font-mono text-[10px] tracking-widest text-[#B8FF00] uppercase sm:text-[11px]">
                  {code} / How It Works
                </p>
                <h3 className="mt-1 text-base font-bold tracking-tight sm:text-xl">{title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-800 text-neutral-400 transition hover:border-[#B8FF00] hover:text-[#B8FF00]"
                aria-label="Close guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div
              className="flex-1 overflow-y-auto px-5 pt-4 pb-6 sm:px-6"
              style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
            >
              <p className="text-xs leading-relaxed text-neutral-300 sm:text-sm">{summary}</p>

              <div
                className={`mt-4 grid grid-cols-1 gap-3 ${
                  steps.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                }`}
              >
                {steps.map((item) => (
                  <div
                    key={item.step}
                    className="flex flex-col rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 sm:p-4"
                  >
                    <span className="font-mono text-[10px] font-bold tracking-wider text-[#B8FF00] sm:text-[11px]">
                      {item.step}
                    </span>
                    <span className="mt-1 text-xs font-semibold text-white sm:text-sm">
                      {item.title}
                    </span>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>

              {note && (
                <p className="mt-4 rounded-xl border border-[#B8FF00]/30 bg-[#B8FF00]/10 px-4 py-3 text-xs leading-relaxed text-[#B8FF00]">
                  {note}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
