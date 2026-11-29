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
          zip.file(`batch_${base}_${i}.png`, res.blob);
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
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Batch Processing</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Embed the same encrypted message across multiple images and download as a ZIP archive.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold">Image Queue ({items.length})</span>
              <div className="flex gap-2">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setItems([]);
                      setZipUrl(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-400 hover:bg-cyan-500/25"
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

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {items.length === 0 ? (
                <p className="py-10 text-center text-xs text-zinc-400">
                  No images queued yet. Tap "Add Images" to select multiple files.
                </p>
              ) : (
                items.map((item, idx) => (
                  <div
                    key={`${item.file.name}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                  >
                    <span className="max-w-[210px] truncate font-medium">{item.file.name}</span>
                    {item.status === 'pending' && <span className="text-zinc-400">Pending</span>}
                    {item.status === 'processing' && (
                      <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                    )}
                    {item.status === 'done' && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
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
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
            <label className="mb-2 block text-sm font-medium">Message</label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Secret message for all queued images..."
              className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm outline-none focus:border-cyan-500 dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 4 chars"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-zinc-800 dark:bg-zinc-950"
              />
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">Algorithm</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as StegoMethod)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-cyan-500 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <option value="LSB">LSB Standard</option>
                <option value="LSB_MATCH">LSB Matching</option>
                <option value="PVD">PVD Edge</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={running}
            onClick={handleRunBatch}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
            {running ? 'Processing Batch...' : 'Process All & Build ZIP'}
          </button>

          {zipUrl && (
            <a
              href={zipUrl}
              download="steganography_batch.zip"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              <Archive className="h-4 w-4" />
              Download ZIP to Downloads
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
