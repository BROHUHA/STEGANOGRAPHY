import { CheckCircle2, Download, Eye, EyeOff, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { encryptMessage, getPasswordStrength } from '../lib/crypto';
import { encodeMessage, getMaxChars, loadImageToCanvas, type StegoMethod } from '../lib/steganography';

const ALGORITHMS: { id: StegoMethod; name: string; desc: string; tag: string }[] = [
  { id: 'LSB', name: 'LSB', desc: 'High capacity', tag: '01' },
  { id: 'LSB_MATCH', name: 'LSB Match', desc: 'Histogram safe', tag: '02' },
  { id: 'PVD', name: 'PVD Edge', desc: 'Contrast adaptive', tag: '03' },
];

export function EncryptView() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [method, setMethod] = useState<StegoMethod>('LSB');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    dataUrl: string;
    fileName: string;
    psnr: number;
    capacityUsed: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = async (selected: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setResult(null);
    setError(null);
    try {
      const { canvas } = await loadImageToCanvas(selected);
      setDimensions({ width: canvas.width, height: canvas.height });
    } catch {
      setError('Could not read image dimensions.');
    }
  };

  const maxChars = dimensions ? getMaxChars(dimensions.width, dimensions.height) : 0;
  const estPayloadLen = message ? Math.ceil(message.length * 1.4) + 120 : 0;
  const capacityPct = maxChars > 0 ? Math.min(100, (estPayloadLen / maxChars) * 100) : 0;
  const strength = getPasswordStrength(password);

  const handleEncrypt = async () => {
    if (!file) return setError('Please select a cover image first.');
    if (!message.trim()) return setError('Please enter a secret message.');
    if (password.length < 4) return setError('Password must be at least 4 characters.');

    setLoading(true);
    setError(null);
    try {
      const encrypted = await encryptMessage(message, password);
      const res = await encodeMessage(file, encrypted, method);
      if (!res.success || !res.dataUrl) {
        setError(res.error ?? 'Failed to encode message.');
        return;
      }
      const base = file.name.replace(/\.[^.]+$/, '');
      setResult({
        dataUrl: res.dataUrl,
        fileName: `${base}_stegnogram.png`,
        psnr: res.psnr ?? 0,
        capacityUsed: res.capacityUsed ?? 0,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Encryption failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="border-b border-neutral-200 pb-5 dark:border-neutral-800">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Encrypt & Embed</h1>
          <span className="font-mono text-xs text-neutral-400 tabular-nums">01 / ENCODE</span>
        </div>
        <p className="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400">
          AES-128-CBC + PBKDF2-SHA256 encryption embedded into a lossless PNG image.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <DropZone
            file={file}
            previewUrl={previewUrl}
            dimensions={dimensions}
            onSelect={handleSelectFile}
            onClear={() => {
              setFile(null);
              setPreviewUrl(null);
              setDimensions(null);
              setResult(null);
            }}
          />

          <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
            <p className="mb-3 font-mono text-[11px] font-medium tracking-widest text-neutral-500 uppercase">
              Algorithm
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {ALGORITHMS.map((algo) => {
                const active = method === algo.id;
                return (
                  <button
                    key={algo.id}
                    type="button"
                    onClick={() => setMethod(algo.id)}
                    className={`rounded-md border p-3 text-left transition ${
                      active
                        ? 'border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                        : 'border-neutral-200 hover:border-neutral-400 dark:border-neutral-800 dark:hover:border-neutral-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{algo.name}</span>
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          active ? 'text-red-500 dark:text-red-600' : 'text-neutral-400'
                        }`}
                      >
                        {algo.tag}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-xs ${
                        active
                          ? 'text-neutral-300 dark:text-neutral-600'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {algo.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-6">
          <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
            <div className="mb-2 flex items-center justify-between">
              <label className="font-mono text-[11px] font-medium tracking-widest text-neutral-500 uppercase">
                Secret Message
              </label>
              <span className="font-mono text-[11px] text-neutral-500 tabular-nums">
                {message.length} chars{maxChars > 0 ? ` • ${capacityPct.toFixed(1)}%` : ''}
              </span>
            </div>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter confidential payload..."
              className="w-full resize-none rounded-md border border-neutral-200 bg-neutral-50 p-3 text-sm outline-none transition focus:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-950 dark:focus:border-neutral-200"
            />
            {dimensions && (
              <div className="mt-2.5 h-1 w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
                <div
                  className={`h-full transition-all ${
                    capacityPct > 85 ? 'bg-red-600' : 'bg-neutral-950 dark:bg-white'
                  }`}
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            )}
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
            <div className="mb-2 flex items-center justify-between">
              <label className="font-mono text-[11px] font-medium tracking-widest text-neutral-500 uppercase">
                Passphrase
              </label>
              <span className="font-mono text-[11px] text-neutral-500">{strength.label}</span>
            </div>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                className="min-h-[44px] w-full rounded-md border border-neutral-200 bg-neutral-50 py-2.5 pr-10 pl-3 text-sm outline-none transition focus:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-950 dark:focus:border-neutral-200"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-2.5 h-1 w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800">
              <div
                className={`h-full transition-all ${strength.color}`}
                style={{ width: `${strength.score}%` }}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-red-600/40 bg-red-600/5 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleEncrypt}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            {loading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {loading ? 'Processing...' : 'Encrypt & Generate PNG'}
          </button>

          {result && (
            <div className="rounded-lg border border-neutral-950 bg-white p-4 dark:border-neutral-200 dark:bg-neutral-900/60">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-red-600" />
                  <div>
                    <p className="text-sm font-semibold">Encoded PNG Ready</p>
                    <p className="font-mono text-[11px] text-neutral-500 tabular-nums">
                      PSNR {result.psnr.toFixed(2)} dB • {result.capacityUsed.toFixed(2)}% used
                    </p>
                  </div>
                </div>
                <a
                  href={result.dataUrl}
                  download={result.fileName}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download PNG
                </a>
              </div>
              <p className="mt-3 flex items-center gap-1.5 border-t border-neutral-100 pt-2.5 text-[11px] text-neutral-500 dark:border-neutral-800">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                Send as a File/Document on messaging apps to prevent lossy compression.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
