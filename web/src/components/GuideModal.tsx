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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-neutral-800 bg-black text-white shadow-2xl sm:max-w-2xl"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-800 px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] tracking-widest text-[#B8FF00] uppercase">
                  {code} / How It Works
                </p>
                <h3 className="truncate text-base font-bold tracking-tight sm:text-lg">{title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-800 text-neutral-400 transition hover:border-[#B8FF00] hover:text-[#B8FF00]"
                aria-label="Close guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
              <p className="text-xs leading-relaxed text-neutral-300 sm:text-sm">{summary}</p>

              <div
                className={`mt-3.5 grid grid-cols-1 gap-2.5 sm:mt-4 sm:gap-3 ${
                  steps.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                }`}
              >
                {steps.map((item) => (
                  <div
                    key={item.step}
                    className="rounded-xl border border-neutral-800 bg-neutral-950 p-3 sm:p-4"
                  >
                    <div className="flex items-center gap-2 sm:flex-col sm:items-start sm:gap-1">
                      <span className="font-mono text-[10px] font-bold tracking-wider text-[#B8FF00]">
                        {item.step}
                      </span>
                      <span className="text-xs font-semibold text-white sm:text-sm">
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-neutral-400 sm:mt-1.5 sm:text-xs">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>

              {note && (
                <p className="mt-3.5 rounded-xl border border-[#B8FF00]/30 bg-[#B8FF00]/10 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#B8FF00] sm:mt-4 sm:text-xs">
                  {note}
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-neutral-800 px-4 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex min-h-[42px] w-full items-center justify-center rounded-full bg-[#B8FF00] px-5 py-2 text-xs font-bold tracking-wider text-black uppercase transition hover:brightness-95"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
