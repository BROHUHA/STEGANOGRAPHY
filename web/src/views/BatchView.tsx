import JSZip from 'jszip';
import { Archive, CheckCircle2, FolderPlus, Loader2, Trash2, XCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { encryptMessage } from '../lib/crypto';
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
  const [zipUrl, setZipUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = Array.from(list).map((file) => ({ file, status: 'pending' as const }));
    setItems((prev) => [...prev, ...next]);
    setZipUrl(null);
  };

  const handleRunBatch = async () => {
    if (items.length === 0) return setError('Please add at least one image.');
    if (!message.trim()) return setError('Please enter a message to embed.');
    if (password.length < 4) return setError('Password must be at least 4 characters.');

    setRunning(true);
    setError(null);
    setZipUrl(null);

    const zip = new JSZip();

    for (let i = 0; i < items.length; i++) {
      setItems((prev) =>
        prev.map((it, idx) => (idx === i ? { ...it, status: 'processing' } : it))
      );

      try {
        const encrypted = await encryptMessage(message, password);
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
    setZipUrl(URL.createObjectURL(zipBlob));
    setRunning(false);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="border-b border-neutral-200 pb-5 dark:border-neutral-800">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Batch Processing</h1>
          <span className="font-mono text-xs text-neutral-400 tabular-nums">04 / BATCH</span>
        </div>
        <p className="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400">
          Embed the same encrypted payload across multiple images and export as a ZIP archive.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/40 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between border-b border-neutral-100 pb-3 dark:border-neutral-800">
            <span className="font-mono text-[11px] font-medium tracking-widest text-neutral-500 uppercase tabular-nums">
              Queue ({items.length})
            </span>
            <div className="flex gap-2">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setItems([]);
                    setZipUrl(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-600/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-semibold transition hover:border-neutral-950 dark:border-neutral-700 dark:hover:border-neutral-200"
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
              <p className="py-12 text-center text-xs text-neutral-400">
                No images queued. Select multiple files to begin.
              </p>
            ) : (
              items.map((item, idx) => (
                <div
                  key={`${item.file.name}-${idx}`}
                  className="flex items-center justify-between rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs dark:border-neutral-800 dark:bg-neutral-950"
                >
                  <span className="max-w-[210px] truncate font-mono">{item.file.name}</span>
                  {item.status === 'pending' && <span className="font-mono text-neutral-400">PENDING</span>}
                  {item.status === 'processing' && (
                    <Loader2 className="h-4 w-4 animate-spin text-neutral-950 dark:text-white" />
                  )}
                  {item.status === 'done' && (
                    <CheckCircle2 className="h-4 w-4 text-neutral-950 dark:text-white" />
                  )}
                  {item.status === 'error' && (
                    <span className="inline-flex items-center gap-1 text-red-600">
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
          <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
            <label className="mb-2 block font-mono text-[11px] font-medium tracking-widest text-neutral-500 uppercase">
              Payload
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Secret message for all queued images..."
              className="w-full resize-none rounded-md border border-neutral-200 bg-neutral-50 p-3 text-sm outline-none focus:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-950 dark:focus:border-neutral-200"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
              <label className="mb-1.5 block font-mono text-[11px] font-medium tracking-widest text-neutral-500 uppercase">
                Passphrase
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 4 chars"
                className="min-h-[40px] w-full rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-950 dark:focus:border-neutral-200"
              />
            </div>
            <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
              <label className="mb-1.5 block font-mono text-[11px] font-medium tracking-widest text-neutral-500 uppercase">
                Algorithm
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as StegoMethod)}
                className="min-h-[40px] w-full rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm outline-none focus:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-950 dark:focus:border-neutral-200"
              >
                <option value="LSB">LSB Standard</option>
                <option value="LSB_MATCH">LSB Matching</option>
                <option value="PVD">PVD Edge</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-red-600/40 bg-red-600/5 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={running}
            onClick={handleRunBatch}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
            {running ? 'Processing Batch...' : 'Process All & Build ZIP'}
          </button>

          {zipUrl && (
            <a
              href={zipUrl}
              download="stegnogram_batch.zip"
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              <Archive className="h-4 w-4" />
              Download ZIP Archive
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
