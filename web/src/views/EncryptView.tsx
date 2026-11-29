import { CheckCircle2, Download, Eye, EyeOff, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { encryptMessage, getPasswordStrength } from '../lib/crypto';
import { encodeMessage, getMaxChars, loadImageToCanvas, type StegoMethod } from '../lib/steganography';

const ALGORITHMS: { id: StegoMethod; name: string; desc: string; badge: string }[] = [
  { id: 'LSB', name: 'LSB Standard', desc: 'Fast & high capacity', badge: 'Balanced' },
  { id: 'LSB_MATCH', name: 'LSB Matching', desc: 'Preserves histogram', badge: 'Stealth' },
  { id: 'PVD', name: 'PVD Edge', desc: 'Adapts to pixel contrast', badge: 'Advanced' },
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
  // Encrypted base64 payload is roughly 1.4x + ~120 chars overhead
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
        fileName: `${base}_encrypted.png`,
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
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Encrypt & Hide Message</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Encrypts your message with AES-128 + PBKDF2 and embeds it into a lossless PNG.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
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

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
            <p className="mb-3 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
              Steganography Algorithm
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {ALGORITHMS.map((algo) => {
                const active = method === algo.id;
                return (
                  <button
                    key={algo.id}
                    type="button"
                    onClick={() => setMethod(algo.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-cyan-500 bg-cyan-500/10 ring-1 ring-cyan-500/40'
                        : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-semibold">{algo.name}</span>
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {algo.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{algo.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium">Secret Message</label>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {message.length} chars {maxChars > 0 ? `• ~${capacityPct.toFixed(1)}% capacity` : ''}
              </span>
            </div>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type or paste the confidential message you want to hide..."
              className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm outline-none transition focus:border-cyan-500 dark:border-zinc-800 dark:bg-zinc-950"
            />
            {dimensions && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className={`h-full transition-all ${
                    capacityPct > 85 ? 'bg-rose-500' : 'bg-cyan-500'
                  }`}
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium">Encryption Password</label>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{strength.label}</span>
            </div>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pr-10 pl-3 text-sm outline-none transition focus:border-cyan-500 dark:border-zinc-800 dark:bg-zinc-950"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className={`h-full transition-all ${strength.color}`}
                style={{ width: `${strength.score}%` }}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleEncrypt}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            {loading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {loading ? 'Encrypting & Embedding...' : 'Encrypt & Generate PNG'}
          </button>

          {result && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold">Encoded Successfully</p>
                    <p className="text-xs text-zinc-400">
                      PSNR: {result.psnr.toFixed(2)} dB • Capacity: {result.capacityUsed.toFixed(2)}%
                    </p>
                  </div>
                </div>
                <a
                  href={result.dataUrl}
                  download={result.fileName}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  Save PNG
                </a>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Tip: On mobile messaging apps, send as a File/Document to avoid lossy compression.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
