import { CheckCircle2, Download, Eye, EyeOff, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { GuideButton } from '../components/GuideModal';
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
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-black sm:text-3xl">
            Encrypt & Embed
          </h2>
          <p className="mt-1 text-xs text-black/75 sm:text-sm">
            AES-128-CBC + PBKDF2-SHA256 encryption embedded into a lossless PNG.
          </p>
        </div>
        <GuideButton
          code="01"
          title="Encrypt & Transmit Safely"
          summary="Everything runs locally in your browser—no image or password ever leaves your device."
          steps={[
            {
              step: 'STEP 01',
              title: 'Encrypt & Embed Locally',
              detail:
                'Your text is encrypted with AES-128-CBC + PBKDF2-SHA256 (100,000 iterations) and embedded into the image pixels as a lossless PNG.',
            },
            {
              step: 'STEP 02',
              title: 'Transmitting Across Devices (Safe)',
              detail:
                'Send the downloaded PNG via AirDrop, Nearby Share, Google Drive, iCloud, Email, or USB—these keep the file 100% uncompressed.',
            },
            {
              step: 'STEP 03',
              title: 'WhatsApp & Telegram Rule',
              detail:
                'Always attach as a Document / File (never as a Photo/Gallery image), otherwise chat compression re-encodes the pixels and erases the hidden message.',
            },
          ]}
          note="Avoid screenshots, Instagram, X, or photo-editing apps before decrypting—any lossy re-save destroys the LSB payload."
        />
      </div>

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

          <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white">
            <p className="mb-3 font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
              Algorithm
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {ALGORITHMS.map((algo) => {
                const active = method === algo.id;
                return (
                  <button
                    key={algo.id}
                    type="button"
                    onClick={() => {
                      setMethod(algo.id);
                      setResult(null);
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-[#B8FF00] bg-[#B8FF00] text-black'
                        : 'border-neutral-800 bg-neutral-950 text-white hover:border-neutral-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{algo.name}</span>
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          active ? 'text-black/70' : 'text-neutral-500'
                        }`}
                      >
                        {algo.tag}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-xs ${
                        active ? 'text-black/75' : 'text-neutral-400'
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
          <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white">
            <div className="mb-2 flex items-center justify-between">
              <label className="font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
                Secret Message
              </label>
              <span className="font-mono text-[11px] text-[#B8FF00] tabular-nums">
                {message.length} chars{maxChars > 0 ? ` • ${capacityPct.toFixed(1)}%` : ''}
              </span>
            </div>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setResult(null);
              }}
              placeholder="Enter confidential payload..."
              className="w-full resize-none rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-[#B8FF00]"
            />
            {dimensions && (
              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-neutral-800">
                <div
                  className={`h-full transition-all ${
                    capacityPct > 85 ? 'bg-rose-500' : 'bg-[#B8FF00]'
                  }`}
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white">
            <div className="mb-2 flex items-center justify-between">
              <label className="font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
                Password
              </label>
              <span className="font-mono text-[11px] text-neutral-400">{strength.label}</span>
            </div>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setResult(null);
                }}
                placeholder="Minimum 4 characters"
                className="min-h-[44px] w-full rounded-xl border border-neutral-800 bg-neutral-950 py-2.5 pr-10 pl-3.5 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-[#B8FF00]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400 hover:text-[#B8FF00]"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-neutral-800">
              <div
                className={`h-full transition-all ${strength.color}`}
                style={{ width: `${strength.score}%` }}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-black px-4 py-3 text-sm text-rose-400">
              {error}
            </div>
          )}

          {result ? (
            <div className="space-y-2.5">
              <a
                href={result.dataUrl}
                download={result.fileName}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border-2 border-black bg-[#B8FF00] px-6 py-3 text-sm font-bold tracking-wider text-black uppercase shadow-lg transition hover:bg-black hover:text-[#B8FF00]"
              >
                <Download className="h-4 w-4" />
                Download Encrypted PNG
              </a>
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 font-mono text-[11px] font-semibold text-black/80 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  PSNR {result.psnr.toFixed(2)} dB • {result.capacityUsed.toFixed(2)}% used
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Send as File/Document
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={handleEncrypt}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-semibold tracking-wider text-[#B8FF00] uppercase shadow-lg transition hover:bg-neutral-900 disabled:opacity-50"
            >
              {loading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {loading ? 'Processing...' : 'Encrypt & Generate PNG'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
