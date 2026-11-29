import JSZip from 'jszip';
import { Archive, CheckCircle2, FolderPlus, Loader2, Share2, Trash2, XCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { protectPayload } from '../lib/crypto';
import { GuideButton } from '../components/GuideModal';
import { shareAsDocument } from '../lib/shareFile';
import { encodeMessage, type StegoMethod } from '../lib/steganography';

interface BatchItem {
  file: File;
  status: 'pending' | 'processing' | 'done' | 'error';
  error?: string;
}

export function BatchView() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<BatchItem[]>([]);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [method, setMethod] = useState<StegoMethod>('LSB');
  const [running, setRunning] = useState(false);
  const [zipResult, setZipResult] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = Array.from(list).map((file) => ({ file, status: 'pending' as const }));
    setItems((prev) => [...prev, ...next]);
    setZipResult(null);
  };

  const handleRunBatch = async () => {
    if (items.length === 0) return setError('Please add at least one image.');
    if (!message.trim()) return setError('Please enter a message to embed.');
    if (password && password.length < 4) {
      return setError('Password must be at least 4 characters (or leave blank).');
    }

    setRunning(true);
    setError(null);
    setZipResult(null);

    const zip = new JSZip();

    for (let i = 0; i < items.length; i++) {
      setItems((prev) =>
        prev.map((it, idx) => (idx === i ? { ...it, status: 'processing' } : it))
      );

      try {
        const encrypted = await protectPayload(message, password);
        const res = await encodeMessage(items[i].file, encrypted, method);
        if (res.success && res.blob) {
          const base = items[i].file.name.replace(/\.[^.]+$/, '');
          zip.file(`stegnogram_${base}_${i}.png`, res.blob);
          setItems((prev) =>
            prev.map((it, idx) => (idx === i ? { ...it, status: 'done' } : it))
          );
        } else {
          setItems((prev) =>
            prev.map((it, idx) =>
              idx === i ? { ...it, status: 'error', error: res.error } : it
            )
          );
        }
      } catch (e) {
        setItems((prev) =>
          prev.map((it, idx) =>
            idx === i
              ? { ...it, status: 'error', error: e instanceof Error ? e.message : 'Failed' }
              : it
          )
        );
      }
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    setZipResult({ blob: zipBlob, url: URL.createObjectURL(zipBlob) });
    setRunning(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-black sm:text-3xl">
            Batch Processing
          </h2>
          <p className="mt-1 text-xs text-black/75 sm:text-sm">
            Embed the same encrypted payload across multiple images and export as a ZIP archive.
          </p>
        </div>
        <GuideButton
          code="04"
          title="Batch Processing"
          summary="Embeds the same encrypted message across multiple cover images in one go."
          steps={[
            {
              step: 'STEP 01',
              title: 'Fresh Salt Per Image',
              detail:
                'Each image receives a uniquely salted AES-encrypted payload so identical messages produce different bitstreams.',
            },
            {
              step: 'STEP 02',
              title: 'Client-Side ZIP Packaging',
              detail:
                'All encoded lossless PNGs are bundled directly in memory into a single stegnogram_batch.zip download.',
            },
          ]}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white lg:col-span-6">
          <div className="mb-3 flex items-center justify-between border-b border-neutral-800 pb-3">
            <span className="font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase tabular-nums">
              Queue ({items.length})
            </span>
            <div className="flex gap-2">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setItems([]);
                    setZipResult(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#B8FF00] px-3.5 py-1.5 text-xs font-bold text-black transition hover:brightness-95"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                Add Images
              </button>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/bmp,image/webp"
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />
            </div>
          </div>

          <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
            {items.length === 0 ? (
              <p className="py-12 text-center text-xs text-neutral-500">
                No images queued. Select multiple files to begin.
              </p>
            ) : (
              items.map((item, idx) => (
                <div
                  key={`${item.file.name}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-xs"
                >
                  <span className="max-w-[210px] truncate font-mono">{item.file.name}</span>
                  {item.status === 'pending' && (
                    <span className="font-mono text-neutral-500">PENDING</span>
                  )}
                  {item.status === 'processing' && (
                    <Loader2 className="h-4 w-4 animate-spin text-[#B8FF00]" />
                  )}
                  {item.status === 'done' && (
                    <CheckCircle2 className="h-4 w-4 text-[#B8FF00]" />
                  )}
                  {item.status === 'error' && (
                    <span className="inline-flex items-center gap-1 text-rose-400">
                      <XCircle className="h-4 w-4" />
                      {item.error}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-5 lg:col-span-6">
          <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white">
            <label className="mb-2 block font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
              Payload
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setZipResult(null);
              }}
              placeholder="Secret message for all queued images..."
              className="w-full resize-none rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#B8FF00]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-neutral-800 bg-black p-4 text-white">
              <label className="mb-1.5 block font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
                Password (Optional)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setZipResult(null);
                }}
                placeholder="Optional (min 4 chars)"
                className="min-h-[40px] w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#B8FF00]"
              />
            </div>
            <div className="rounded-2xl border border-neutral-800 bg-black p-4 text-white">
              <label className="mb-1.5 block font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
                Algorithm
              </label>
              <select
                value={method}
                onChange={(e) => {
                  setMethod(e.target.value as StegoMethod);
                  setZipResult(null);
                }}
                className="min-h-[40px] w-full rounded-xl border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-white outline-none focus:border-[#B8FF00]"
              >
                <option value="LSB">LSB Standard</option>
                <option value="LSB_MATCH">LSB Matching</option>
                <option value="PVD">PVD Edge</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-black px-4 py-3 text-sm text-rose-400">
              {error}
            </div>
          )}

          {zipResult ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href={zipResult.url}
                download="stegnogram_batch.zip"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border-2 border-black bg-[#B8FF00] px-5 py-3 text-xs font-bold tracking-wider text-black uppercase shadow-lg transition hover:bg-black hover:text-[#B8FF00] sm:text-sm"
              >
                <Archive className="h-4 w-4 shrink-0" />
                Download ZIP
              </a>
              <button
                type="button"
                onClick={() => shareAsDocument(zipResult.blob, 'stegnogram_batch.zip')}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-black px-5 py-3 text-xs font-semibold tracking-wider text-[#B8FF00] uppercase shadow-lg transition hover:bg-neutral-900 sm:text-sm"
              >
                <Share2 className="h-4 w-4 shrink-0" />
                Share as Document
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={running}
              onClick={handleRunBatch}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-semibold tracking-wider text-[#B8FF00] uppercase shadow-lg transition hover:bg-neutral-900 disabled:opacity-50"
            >
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
              {running ? 'Processing Batch...' : 'Process All & Build ZIP'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
