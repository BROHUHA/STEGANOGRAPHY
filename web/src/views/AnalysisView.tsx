import { Activity, AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DropZone } from '../components/DropZone';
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
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Steganalysis Inspector</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Run Chi-Square, LSB uniformity, and Shannon Entropy checks to detect hidden payloads.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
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
            label="Drop any image to inspect"
            hint="Analyzes pixel distribution, LSBs, and grayscale entropy"
          />

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            {loading ? 'Analyzing Pixels...' : 'Run Full Steganalysis'}
          </button>
        </div>

        <div className="space-y-4">
          {report ? (
            <>
              <div
                className={`flex items-center justify-between rounded-2xl border p-4 ${
                  report.confidence >= 60
                    ? 'border-amber-500/40 bg-amber-500/10'
                    : 'border-emerald-500/40 bg-emerald-500/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  {report.confidence >= 60 ? (
                    <AlertTriangle className="h-6 w-6 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                  )}
                  <div>
                    <p className="text-sm font-bold">{report.verdict}</p>
                    <p className="text-xs text-zinc-400">
                      Suspicion Confidence: {report.confidence.toFixed(0)}%
                    </p>
                  </div>
                </div>
                <Activity className="h-5 w-5 text-zinc-400" />
              </div>

              <MetricCard
                title="Chi-Square Distribution"
                value={report.chiSquare.score.toFixed(2)}
                sub={report.chiSquare.message}
                suspicious={report.chiSquare.suspicious}
                pct={Math.min(100, report.chiSquare.score)}
              />
              <MetricCard
                title="LSB Uniformity"
                value={`${report.lsb.randomness.toFixed(2)}%`}
                sub={report.lsb.message}
                suspicious={report.lsb.suspicious}
                pct={report.lsb.randomness}
              />
              <MetricCard
                title="Shannon Entropy"
                value={report.entropy.value.toFixed(3)}
                sub={`${report.entropy.message} (Expected ${report.entropy.expected})`}
                suspicious={report.entropy.suspicious}
                pct={Math.min(100, (report.entropy.value / 8) * 100)}
              />
            </>
          ) : (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 p-8 text-center dark:border-zinc-800">
              <Activity className="mb-2 h-8 w-8 text-zinc-500" />
              <p className="text-sm font-medium text-zinc-400">
                Select an image and run steganalysis to view metrics.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  sub,
  suspicious,
  pct,
}: {
  title: string;
  value: string;
  sub: string;
  suspicious: boolean;
  pct: number;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{title}</span>
        <span
          className={`text-sm font-bold ${
            suspicious ? 'text-amber-400' : 'text-emerald-400'
          }`}
        >
          {value}
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className={`h-full transition-all ${suspicious ? 'bg-amber-400' : 'bg-emerald-400'}`}
          style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">{sub}</p>
    </div>
  );
}
