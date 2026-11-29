import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Lock,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { FilePreview } from '../components/FilePreview';
import { GuideButton } from '../components/GuideModal';
import { getPasswordStrength, protectPayload } from '../lib/crypto';
import { serializeFilePayload } from '../lib/filePayload';
import { shareAsDocument } from '../lib/shareFile';
import {
  encodeMessage,
  getMaxChars,
  loadImageToCanvas,
  type StegoMethod,
} from '../lib/steganography';

const ALGORITHMS: { id: StegoMethod; name: string; desc: string; tag: string }[] = [
  { id: 'LSB', name: 'LSB', desc: 'High capacity', tag: '01' },
  { id: 'LSB_MATCH', name: 'LSB Match', desc: 'Histogram safe', tag: '02' },
  { id: 'PVD', name: 'PVD Edge', desc: 'Contrast adaptive', tag: '03' },
];

export function EncryptView() {
  const secretFileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [payloadType, setPayloadType] = useState<'text' | 'file'>('file');
  const [message, setMessage] = useState('');
  const [secretFile, setSecretFile] = useState<File | null>(null);
  const [secretFileUrl, setSecretFileUrl] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [method, setMethod] = useState<StegoMethod>('LSB');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    dataUrl: string;
    fileName: string;
    psnr: number;
    capacityUsed: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (secretFileUrl) URL.revokeObjectURL(secretFileUrl);
    };
  }, [previewUrl, secretFileUrl]);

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
  const maxFileBytes = maxChars > 220 ? Math.floor((maxChars - 220) / 2.38) : 0;
  const formatSize = (bytes: number) =>
    bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
      : `${(bytes / 1024).toFixed(1)} KB`;
  const rawPayloadLen =
    payloadType === 'text' ? message.length : secretFile ? Math.ceil(secretFile.size * 1.35) + 80 : 0;
  const estEncryptedLen =
    rawPayloadLen > 0
      ? password
        ? Math.ceil(rawPayloadLen * 1.78) + 124
        : rawPayloadLen + 10
      : 0;
  const capacityPct = maxChars > 0 ? Math.min(100, (estEncryptedLen / maxChars) * 100) : 0;
  const strength = getPasswordStrength(password);

  const handleEncrypt = async () => {
    if (!file) return setError('Please select a cover image first.');
    if (payloadType === 'text' && !message.trim()) {
      return setError('Please enter a secret message.');
    }
    if (payloadType === 'file' && !secretFile) {
      return setError('Please select a file to hide.');
    }
    if (password && password.length < 4) {
      return setError('Password must be at least 4 characters (or leave blank).');
    }

    setLoading(true);
    setError(null);
    try {
      const payload =
        payloadType === 'text' ? message : await serializeFilePayload(secretFile!);
      const encrypted = await protectPayload(payload, password);
      const res = await encodeMessage(file, encrypted, method);
        if (!res.success || !res.dataUrl || !res.blob) {
          setError(res.error ?? 'Failed to encode payload.');
          return;
        }
        const base = file.name.replace(/\.[^.]+$/, '');
        setResult({
          blob: res.blob,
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
              Hide AES-128 encrypted text or files inside a lossless PNG.
            </p>
          </div>
          <GuideButton
            code="01"
            title="Encrypt & Transmit Safely"
            summary="Everything runs locally in your browser—no image, file, or password ever leaves your device."
            steps={[
              {
                step: 'STEP 01',
                title: 'Text or File Payload',
                detail:
                  'Hide secret text or any small file (.txt, .pdf, .zip, image) encrypted with AES-128-CBC + PBKDF2-SHA256.',
              },
              {
                step: 'STEP 02',
                title: 'Transmitting Across Devices',
                detail:
                  'Send the downloaded PNG via AirDrop, Nearby Share, Google Drive, iCloud, Email, or USB—these keep the file uncompressed.',
              },
              {
                step: 'STEP 03',
                title: 'WhatsApp & Telegram Rule',
                detail:
                  'Always attach as a Document / File (never as a Photo/Gallery image), otherwise chat compression erases the hidden bits.',
              },
            ]}
            note="Avoid screenshots, Instagram, X, or photo-editing apps before decrypting—any lossy re-save destroys the LSB payload."
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-5 lg:col-span-6">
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
                      className={`rounded-xl border p-3 text-left transition ${active
                          ? 'border-[#B8FF00] bg-[#B8FF00] text-black'
                          : 'border-neutral-800 bg-neutral-950 text-white hover:border-neutral-600'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{algo.name}</span>
                        <span
                          className={`font-mono text-[10px] tabular-nums ${active ? 'text-black/70' : 'text-neutral-500'
                            }`}
                        >
                          {algo.tag}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-xs ${active ? 'text-black/75' : 'text-neutral-400'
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

          <div className="min-w-0 space-y-5 lg:col-span-6">
            <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-full border border-neutral-800 bg-neutral-950 p-0.5">
                  {(['file', 'text'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setPayloadType(t);
                        setResult(null);
                        setError(null);
                      }}
                      className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold tracking-widest uppercase transition ${payloadType === t
                          ? 'bg-[#B8FF00] text-black'
                          : 'text-neutral-400 hover:text-white'
                        }`}
                    >
                      {t === 'text' ? 'Secret Text' : 'Hide File'}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[11px] text-[#B8FF00] tabular-nums">
                  {payloadType === 'text'
                    ? `${message.length} chars${maxChars > 0 ? ` • ${capacityPct.toFixed(1)}%` : ''}`
                    : secretFile
                      ? `${formatSize(secretFile.size)}${maxFileBytes > 0 ? ` / ${formatSize(maxFileBytes)} (${capacityPct.toFixed(1)}%)` : ''}`
                      : maxFileBytes > 0
                        ? `Max ${formatSize(maxFileBytes)}`
                        : 'No file'}
                </span>
              </div>

              {payloadType === 'text' ? (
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
              ) : (
                <div
                  onClick={() => secretFileRef.current?.click()}
                  className="flex min-h-[132px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-700 bg-neutral-950 p-4 text-center transition hover:border-[#B8FF00]"
                >
                  <input
                    ref={secretFileRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      if (secretFileUrl) URL.revokeObjectURL(secretFileUrl);
                      setSecretFile(f);
                      setSecretFileUrl(f ? URL.createObjectURL(f) : null);
                      setResult(null);
                    }}
                  />
                  {secretFile && secretFileUrl ? (
                    <FilePreview
                      name={secretFile.name}
                      type={secretFile.type}
                      size={secretFile.size}
                      url={secretFileUrl}
                      blob={secretFile}
                    />
                  ) : (
                    <>
                      <FileUp className="h-6 w-6 text-[#B8FF00]" />
                      <p className="max-w-full truncate text-xs font-medium text-white">
                        Tap to select any file to hide (.txt, .pdf, .zip)
                      </p>
                      <p className="font-mono text-[10px] text-neutral-500">
                        {maxFileBytes > 0
                          ? `Max file size for this image: ${formatSize(maxFileBytes)}`
                          : 'Select a cover image to calculate max file size'}
                      </p>
                    </>
                  )}
                </div>
              )}

              {dimensions && (
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-neutral-800">
                  <div
                    className={`h-full transition-all ${capacityPct > 85 ? 'bg-rose-500' : 'bg-[#B8FF00]'
                      }`}
                    style={{ width: `${capacityPct}%` }}
                  />
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white">
              <div className="mb-2 flex items-center justify-between">
                <label className="font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
                  Password (Optional)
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
                  placeholder="Leave blank for no password, or min 4 chars"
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
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <a
                    href={result.dataUrl}
                    download={result.fileName}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border-2 border-black bg-[#B8FF00] px-5 py-3 text-xs font-bold tracking-wider text-black uppercase shadow-lg transition hover:bg-black hover:text-[#B8FF00] sm:text-sm"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    Download PNG
                  </a>
                  <button
                    type="button"
                    onClick={() => shareAsDocument(result.blob, result.fileName)}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-black px-5 py-3 text-xs font-semibold tracking-wider text-[#B8FF00] uppercase shadow-lg transition hover:bg-neutral-900 sm:text-sm"
                  >
                    <Share2 className="h-4 w-4 shrink-0" />
                    Share as Document
                  </button>
                </div>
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
