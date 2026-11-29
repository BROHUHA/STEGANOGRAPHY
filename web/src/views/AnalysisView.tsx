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
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="border-b border-neutral-200 pb-5 dark:border-neutral-800">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Steganalysis</h1>
          <span className="font-mono text-xs text-neutral-400 tabular-nums">03 / INSPECT</span>
        </div>
        <p className="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400">
          Statistical inspection using Chi-Square, LSB uniformity, and Shannon Entropy.
        </p>
      </header>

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
            <div className="rounded-md border border-red-600/40 bg-red-600/5 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            <Search className="h-4 w-4" />
            {loading ? 'Inspecting Pixels...' : 'Run Steganalysis'}
          </button>
        </div>

        <div className="space-y-4 lg:col-span-6">
          {report ? (
            <>
              <div
                className={`flex items-center justify-between rounded-lg border p-4 ${
                  report.confidence >= 60
                    ? 'border-red-600 bg-red-600/5'
                    : 'border-neutral-950 bg-white dark:border-neutral-200 dark:bg-neutral-900/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  {report.confidence >= 60 ? (
                    <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-neutral-950 dark:text-white" />
                  )}
                  <div>
                    <p className="text-sm font-bold">{report.verdict}</p>
                    <p className="font-mono text-[11px] text-neutral-500 tabular-nums">
                      CONFIDENCE: {report.confidence.toFixed(0)}%
                    </p>
                  </div>
                </div>
                <Activity className="h-4 w-4 text-neutral-400" />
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
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-lg border border-neutral-200 bg-white p-8 text-center dark:border-neutral-800 dark:bg-neutral-900/40">
              <Activity className="mb-2 h-6 w-6 text-neutral-400" />
              <p className="text-sm font-medium text-neutral-500">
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
    <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">
          <span className="mr-2 font-mono text-xs text-neutral-400">{code}</span>
          {title}
        </span>
        <span
          className={`font-mono text-sm font-bold tabular-nums ${
            suspicious ? 'text-red-600' : 'text-neutral-950 dark:text-white'
          }`}
        >
          {value}
        </span>
      </div>
      <div className="mt-2.5 h-1 w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
        <div
          className={`h-full transition-all ${
            suspicious ? 'bg-red-600' : 'bg-neutral-950 dark:bg-white'
          }`}
          style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">{sub}</p>
    </div>
  );
}
