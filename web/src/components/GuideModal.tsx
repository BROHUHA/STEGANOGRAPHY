import { HelpCircle, X } from 'lucide-react';
import { useState } from 'react';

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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-black/25 bg-black/5 px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-widest text-black transition hover:border-black hover:bg-black hover:text-[#B8FF00] tabular-nums"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        <span>{code} / GUIDE</span>
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-3xl border border-neutral-800 bg-black p-6 text-white shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-neutral-800 pb-4">
              <div>
                <p className="font-mono text-[11px] tracking-widest text-[#B8FF00] uppercase">
                  {code} / How It Works
                </p>
                <h3 className="mt-1 text-lg font-bold tracking-tight">{title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-800 text-neutral-400 transition hover:border-[#B8FF00] hover:text-[#B8FF00]"
                aria-label="Close guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-neutral-300">{summary}</p>

            <div className="mt-4 space-y-2.5">
              {steps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-neutral-800 bg-neutral-950 p-3.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#B8FF00]">
                      {item.step}
                    </span>
                    <span className="text-xs font-semibold text-white">{item.title}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-400">{item.detail}</p>
                </div>
              ))}
            </div>

            {note && (
              <p className="mt-4 rounded-xl border border-[#B8FF00]/30 bg-[#B8FF00]/10 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#B8FF00]">
                {note}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
