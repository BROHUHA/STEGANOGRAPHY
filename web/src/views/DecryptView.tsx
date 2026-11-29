import { Check, Copy, Download, Eye, EyeOff, Unlock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { decryptMessage } from '../lib/crypto';
import { decodeMessage, loadImageToCanvas } from '../lib/steganography';

export function DecryptView() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decodedText, setDecodedText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = async (selected: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setDecodedText(null);
    setError(null);
    try {
      const { canvas } = await loadImageToCanvas(selected);
      setDimensions({ width: canvas.width, height: canvas.height });
    } catch {
      setError('Could not read image.');
    }
  };

  const handleDecrypt = async () => {
    if (!file) return setError('Please select an encrypted PNG image.');
    if (!password) return setError('Please enter the decryption password.');

    setLoading(true);
    setError(null);
    setDecodedText(null);

    try {
      const extracted = await decodeMessage(file);
      if (!extracted.success || !extracted.message) {
        setError(extracted.error ?? 'No hidden message found in this image.');
        return;
      }
      const plaintext = await decryptMessage(extracted.message, password);
      setDecodedText(plaintext);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Incorrect password or corrupted data.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!decodedText) return;
    await navigator.clipboard.writeText(decodedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadTxt = () => {
    if (!decodedText) return;
    const blob = new Blob([decodedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'decrypted_message.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Decrypt Hidden Message</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Extract and decrypt hidden messages from PNG images created by Steganography Pro.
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
              setDecodedText(null);
            }}
            label="Drop encrypted PNG or tap to browse"
            hint="Use lossless PNGs (compatible with desktop & mobile)"
          />

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
            <label className="mb-2 block text-sm font-medium">Decryption Password</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleDecrypt()}
                placeholder="Enter the password used to encrypt"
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
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleDecrypt}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <Unlock className="h-4 w-4" />
            {loading ? 'Extracting & Decrypting...' : 'Reveal Message'}
          </button>
        </div>

        <div className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-semibold">Extracted Message</span>
            {decodedText !== null && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Save .txt
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 p-4 font-mono text-sm whitespace-pre-wrap dark:border-zinc-800 dark:bg-zinc-950">
            {decodedText !== null ? (
              decodedText
            ) : (
              <span className="font-sans text-zinc-400">
                Your decrypted secret message will appear here...
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
