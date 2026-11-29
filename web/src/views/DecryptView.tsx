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
    if (!password) return setError('Please enter the decryption passphrase.');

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
    a.download = 'stegnogram_message.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="border-b border-neutral-200 pb-5 dark:border-neutral-800">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Decrypt & Extract</h1>
          <span className="font-mono text-xs text-neutral-400 tabular-nums">02 / DECODE</span>
        </div>
        <p className="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400">
          Extract and decrypt hidden payloads from lossless PNG images.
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
              setDecodedText(null);
            }}
            label="Select or drop encrypted PNG"
            hint="Lossless PNG required to preserve pixel LSBs"
          />

          <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
            <label className="mb-2 block font-mono text-[11px] font-medium tracking-widest text-neutral-500 uppercase">
              Passphrase
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleDecrypt()}
                placeholder="Enter decryption passphrase"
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
          </div>

          {error && (
            <div className="rounded-md border border-red-600/40 bg-red-600/5 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleDecrypt}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            <Unlock className="h-4 w-4" />
            {loading ? 'Extracting...' : 'Reveal Hidden Message'}
          </button>
        </div>

        <div className="flex flex-col rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900/40 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between border-b border-neutral-100 pb-3 dark:border-neutral-800">
            <span className="font-mono text-[11px] font-medium tracking-widest text-neutral-500 uppercase">
              Extracted Output
            </span>
            {decodedText !== null && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-2.5 py-1 text-xs font-medium transition hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-red-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="inline-flex items-center gap-1 rounded-md border border-neutral-200 px-2.5 py-1 text-xs font-medium transition hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  .TXT
                </button>
              </div>
            )}
          </div>

          <div className="min-h-[240px] flex-1 rounded-md border border-neutral-200 bg-neutral-50 p-4 font-mono text-sm whitespace-pre-wrap dark:border-neutral-800 dark:bg-neutral-950">
            {decodedText !== null ? (
              decodedText
            ) : (
              <span className="font-sans text-neutral-400">
                Decrypted payload will appear here...
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
