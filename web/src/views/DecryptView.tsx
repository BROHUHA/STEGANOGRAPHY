import { Check, Copy, Download, Eye, EyeOff, FileDown, Unlock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DropZone } from '../components/DropZone';
import { GuideButton } from '../components/GuideModal';
import { decryptMessage } from '../lib/crypto';
import { tryParseFilePayload, type DecodedFilePayload } from '../lib/filePayload';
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
  const [decodedFile, setDecodedFile] = useState<DecodedFilePayload | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (decodedFile) URL.revokeObjectURL(decodedFile.url);
    };
  }, [previewUrl, decodedFile]);

  const handleSelectFile = async (selected: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (decodedFile) URL.revokeObjectURL(decodedFile.url);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setDecodedText(null);
    setDecodedFile(null);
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
    if (decodedFile) URL.revokeObjectURL(decodedFile.url);
    setDecodedFile(null);

    try {
      const extracted = await decodeMessage(file);
      if (!extracted.success || !extracted.message) {
        setError(extracted.error ?? 'No hidden message found in this image.');
        return;
      }
      const plaintext = await decryptMessage(extracted.message, password);
      const filePayload = tryParseFilePayload(plaintext);
      if (filePayload) {
        setDecodedFile(filePayload);
      } else {
        setDecodedText(plaintext);
      }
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
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-black sm:text-3xl">
            Decrypt & Extract
          </h2>
          <p className="mt-1 text-xs text-black/75 sm:text-sm">
            Extract hidden text or files from lossless PNG images.
          </p>
        </div>
        <GuideButton
          code="02"
          title="Decrypt & Extract"
          summary="Extracts hidden text or files from a lossless PNG and verifies the password locally."
          steps={[
            {
              step: 'STEP 01',
              title: 'LSB Bitstream Extraction',
              detail:
                'Reads the least significant bit of each RGB channel sequentially until the end-of-message marker is found.',
            },
            {
              step: 'STEP 02',
              title: 'Auto-Detect Text or File',
              detail:
                'Verifies your password + HMAC signature and automatically restores either plain text or the original hidden file.',
            },
          ]}
          note="Only lossless PNGs preserve the exact pixel bits. Screenshots or JPEG re-saves will corrupt the hidden payload."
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
              setDecodedText(null);
              setDecodedFile(null);
            }}
            label="Select or drop encrypted PNG"
            hint="Lossless PNG required to preserve pixel LSBs"
          />

          <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white">
            <label className="mb-2 block font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
              Password
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleDecrypt()}
                placeholder="Enter decryption password"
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
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-black px-4 py-3 text-sm text-rose-400">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleDecrypt}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-semibold tracking-wider text-[#B8FF00] uppercase shadow-lg transition hover:bg-neutral-900 disabled:opacity-50"
          >
            <Unlock className="h-4 w-4" />
            {loading ? 'Extracting...' : 'Reveal Hidden Payload'}
          </button>
        </div>

        <div className="flex flex-col rounded-2xl border border-neutral-800 bg-black p-5 text-white lg:col-span-6">
          <div className="mb-3 flex items-center justify-between border-b border-neutral-800 pb-3">
            <span className="font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
              Extracted Output
            </span>
            {decodedText !== null && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-full border border-neutral-700 px-3 py-1 text-xs font-medium text-white transition hover:border-[#B8FF00] hover:text-[#B8FF00]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#B8FF00]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="inline-flex items-center gap-1 rounded-full bg-[#B8FF00] px-3 py-1 text-xs font-bold text-black transition hover:brightness-95"
                >
                  <Download className="h-3.5 w-3.5" />
                  .TXT
                </button>
              </div>
            )}
          </div>

          {decodedFile ? (
            <div className="flex min-h-[240px] flex-1 flex-col items-center justify-center gap-4 rounded-xl border border-neutral-800 bg-neutral-950 p-6 text-center">
              <FileDown className="h-8 w-8 text-[#B8FF00]" />
              <div>
                <p className="text-sm font-semibold text-white">{decodedFile.name}</p>
                <p className="mt-1 font-mono text-xs text-neutral-400">
                  {(decodedFile.size / 1024).toFixed(1)} KB • {decodedFile.type}
                </p>
              </div>
              <a
                href={decodedFile.url}
                download={decodedFile.name}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#B8FF00] px-5 py-2 text-xs font-bold tracking-wider text-black uppercase transition hover:brightness-95"
              >
                <Download className="h-4 w-4" />
                Download Hidden File
              </a>
            </div>
          ) : (
            <div className="min-h-[240px] flex-1 rounded-xl border border-neutral-800 bg-neutral-950 p-4 font-mono text-sm whitespace-pre-wrap text-white">
              {decodedText !== null ? (
                decodedText
              ) : (
                <span className="font-sans text-neutral-500">
                  Decrypted text or file will appear here...
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
