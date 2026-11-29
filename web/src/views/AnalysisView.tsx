import { Activity, AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { GuideButton } from '../components/GuideModal';
import { analyzeImage, type AnalysisReport } from '../lib/steganalysis';

export function AnalysisView() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = (selected: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setReport(null);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!file) return setError('Please select an image to analyze.');
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeImage(file);
      setReport(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-black sm:text-3xl">
            Steganalysis
          </h2>
          <p className="mt-1 text-xs text-black/75 sm:text-sm">
            Statistical inspection using Chi-Square, LSB uniformity, and Shannon Entropy.
          </p>
        </div>
        <GuideButton
          code="03"
          title="Steganalysis Inspection"
          summary="Runs three statistical tests on the image pixels to detect signs of hidden data."
          steps={[
            {
              step: 'M1',
              title: 'Chi-Square Distribution',
              detail:
                'Compares observed RGB byte frequencies against a uniform distribution. Scores above 50 indicate potential manipulation.',
            },
            {
              step: 'M2',
              title: 'LSB Uniformity',
              detail:
                'Measures how close the 0/1 bit ratio in the least-significant-bit plane is to 50/50—encrypted payloads create high bit uniformity.',
            },
            {
              step: 'M3',
              title: 'Shannon Entropy',
              detail:
                'Calculates grayscale histogram entropy. Natural photos typically fall between 7.30 and 7.90.',
            },
          ]}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <DropZone
            file={file}
            previewUrl={previewUrl}
            dimensions={report?.dimensions ?? null}
            onSelect={handleSelectFile}
            onClear={() => {
              setFile(null);
              setPreviewUrl(null);
              setReport(null);
            }}
            label="Select or drop image to inspect"
            hint="Analyzes RGB distribution, LSB plane, and grayscale entropy"
          />

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-black px-4 py-3 text-sm text-rose-400">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-semibold tracking-wider text-[#B8FF00] uppercase shadow-lg transition hover:bg-neutral-900 disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            {loading ? 'Inspecting Pixels...' : 'Run Steganalysis'}
          </button>
        </div>

        <div className="space-y-4 lg:col-span-6">
          {report ? (
            <>
              <div className="flex items-center justify-between rounded-2xl border border-neutral-800 bg-black p-5 text-white">
                <div className="flex items-center gap-3">
                  {report.confidence >= 60 ? (
                    <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#B8FF00]" />
                  )}
                  <div>
                    <p className="text-sm font-bold">{report.verdict}</p>
                    <p className="font-mono text-[11px] text-neutral-400 tabular-nums">
                      CONFIDENCE: {report.confidence.toFixed(0)}%
                    </p>
                  </div>
                </div>
                <Activity className="h-4 w-4 text-[#B8FF00]" />
              </div>

              <MetricCard
                code="M1"
                title="Chi-Square Distribution"
                value={report.chiSquare.score.toFixed(2)}
                sub={report.chiSquare.message}
                suspicious={report.chiSquare.suspicious}
                pct={Math.min(100, report.chiSquare.score)}
              />
              <MetricCard
                code="M2"
                title="LSB Uniformity"
                value={`${report.lsb.randomness.toFixed(2)}%`}
                sub={report.lsb.message}
                suspicious={report.lsb.suspicious}
                pct={report.lsb.randomness}
              />
              <MetricCard
                code="M3"
                title="Shannon Entropy"
                value={report.entropy.value.toFixed(3)}
                sub={`${report.entropy.message} (${report.entropy.expected})`}
                suspicious={report.entropy.suspicious}
                pct={Math.min(100, (report.entropy.value / 8) * 100)}
              />
            </>
          ) : (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-2xl border border-neutral-800 bg-black p-8 text-center text-white">
              <Activity className="mb-2 h-6 w-6 text-[#B8FF00]" />
              <p className="text-sm font-medium text-neutral-400">
                Select an image and run inspection to view metrics.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  code,
  title,
  value,
  sub,
  suspicious,
  pct,
}: {
  code: string;
  title: string;
  value: string;
  sub: string;
  suspicious: boolean;
  pct: number;
}) {
  return (
    <div className="rounded-2xl border border-neutral-800 bg-black p-4 text-white">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">
          <span className="mr-2 font-mono text-xs text-neutral-500">{code}</span>
          {title}
        </span>
        <span
          className={`font-mono text-sm font-bold tabular-nums ${
            suspicious ? 'text-amber-400' : 'text-[#B8FF00]'
          }`}
        >
          {value}
        </span>
      </div>
      <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-neutral-800">
        <div
          className={`h-full transition-all ${suspicious ? 'bg-amber-400' : 'bg-[#B8FF00]'}`}
          style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-neutral-400">{sub}</p>
    </div>
  );
}
