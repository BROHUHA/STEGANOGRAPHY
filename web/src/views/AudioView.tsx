import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Lock,
  Music,
  Share2,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FilePreview } from '../components/FilePreview';
import { GuideButton } from '../components/GuideModal';
import {
  decodeAudioMessage,
  encodeAudioMessage,
  inspectAudioFile,
  type AudioInfo,
} from '../lib/audioStego';
import { getPasswordStrength, protectPayload, unprotectPayload } from '../lib/crypto';
import {
  serializeFilePayload,
  tryParseFilePayload,
  type DecodedFilePayload,
} from '../lib/filePayload';
import { shareAsDocument } from '../lib/shareFile';

export function AudioView() {
  const inputRef = useRef<HTMLInputElement>(null);
  const secretFileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [payloadType, setPayloadType] = useState<'file' | 'text'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [info, setInfo] = useState<AudioInfo | null>(null);
  const [message, setMessage] = useState('');
  const [secretFile, setSecretFile] = useState<File | null>(null);
  const [secretFileUrl, setSecretFileUrl] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [encodedResult, setEncodedResult] = useState<{
    blob: Blob;
    url: string;
    fileName: string;
    capacityUsed: number;
  } | null>(null);
  const [decodedText, setDecodedText] = useState<string | null>(null);
  const [decodedFile, setDecodedFile] = useState<DecodedFilePayload | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (encodedResult) URL.revokeObjectURL(encodedResult.url);
      if (secretFileUrl) URL.revokeObjectURL(secretFileUrl);
      if (decodedFile) URL.revokeObjectURL(decodedFile.url);
    };
  }, [audioUrl, encodedResult, secretFileUrl, decodedFile]);

  const handleSelectFile = async (selected: File) => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    if (encodedResult) URL.revokeObjectURL(encodedResult.url);
    setFile(selected);
    setAudioUrl(URL.createObjectURL(selected));
    setEncodedResult(null);
    setDecodedText(null);
    setError(null);
    setInfo(null);

    try {
      const audioInfo = await inspectAudioFile(selected);
      setInfo(audioInfo);
    } catch {
      setError('Could not read audio file.');
    }
  };

  const clearFile = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    if (encodedResult) URL.revokeObjectURL(encodedResult.url);
    setFile(null);
    setAudioUrl(null);
    setInfo(null);
    setEncodedResult(null);
    setDecodedText(null);
    setError(null);
  };

  const maxFileBytes =
    info && info.maxChars > 220
      ? Math.floor((info.maxChars - 220) / (password ? 2.38 : 1.35))
      : 0;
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
  const capacityPct =
    info && info.maxChars > 0 ? Math.min(100, (estEncryptedLen / info.maxChars) * 100) : 0;
  const strength = getPasswordStrength(password);

  const handleEncode = async () => {
    if (!file) return setError('Please select an audio file first.');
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
      const res = await encodeAudioMessage(file, encrypted);
        if (!res.success || !res.url || !res.blob) {
          setError(res.error ?? 'Failed to encode audio.');
          return;
        }
        const base = file.name.replace(/\.[^.]+$/, '');
        setEncodedResult({
          blob: res.blob,
          url: res.url,
          fileName: `${base}_stegnogram.wav`,
          capacityUsed: res.capacityUsed ?? 0,
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Audio encoding failed.');
      } finally {
        setLoading(false);
      }
    };

    const handleDecode = async () => {
      if (!file) return setError('Please select an encrypted .WAV file.');

      setLoading(true);
      setError(null);
      setDecodedText(null);
      if (decodedFile) URL.revokeObjectURL(decodedFile.url);
      setDecodedFile(null);
      try {
        const extracted = await decodeAudioMessage(file);
        if (!extracted.success || !extracted.message) {
          setError(extracted.error ?? 'No hidden message found in this audio.');
          return;
        }
        const plaintext = await unprotectPayload(extracted.message, password);
        const filePayload = tryParseFilePayload(plaintext);
        if (filePayload) {
          setDecodedFile(filePayload);
        } else {
          setDecodedText(plaintext);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Incorrect password or corrupted audio.');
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

    return (
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-black sm:text-3xl">
              Audio Steganography
            </h2>
            <p className="mt-1 text-xs text-black/75 sm:text-sm">
              Hide and extract AES-encrypted messages inside 16-bit PCM WAV audio.
            </p>
          </div>
          <GuideButton
            code="05"
            title="Audio Steganography (.WAV)"
            summary="Embeds encrypted data into the least significant bit of 16-bit audio samples—inaudible to the human ear."
            steps={[
              {
                step: 'STEP 01',
                title: 'Any Audio Input',
                detail:
                  'Drop a .WAV, .MP3, or .M4A file to encode. It is converted to uncompressed 16-bit PCM WAV locally.',
              },
              {
                step: 'STEP 02',
                title: 'PCM Sample LSB',
                detail:
                  'Each character bit is embedded into the lowest bit of the audio waveform samples with zero audible noise.',
              },
              {
                step: 'STEP 03',
                title: 'Share as .WAV File',
                detail:
                  'Always send the exported .WAV as a Document/File—converting to MP3 or voice notes strips the hidden bits.',
              },
            ]}
          />
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex rounded-full border border-black/20 bg-black/5 p-1">
          {(['encode', 'decode'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError(null);
                setEncodedResult(null);
                setDecodedText(null);
              }}
              className={`rounded-full px-4 py-1.5 font-mono text-xs font-bold tracking-wider uppercase transition ${mode === m ? 'bg-black text-[#B8FF00]' : 'text-black/70 hover:text-black'
                }`}
            >
              {m === 'encode' ? 'Hide in Audio' : 'Extract from Audio'}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Audio DropZone */}
          <div className="space-y-5 lg:col-span-6">
            <div
              onClick={() => inputRef.current?.click()}
              className="group relative cursor-pointer overflow-hidden rounded-2xl border border-neutral-800 bg-black p-6 text-white transition hover:border-neutral-600"
            >
              <input
                ref={inputRef}
                type="file"
                accept={mode === 'decode' ? '.wav,audio/wav' : 'audio/*'}
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) handleSelectFile(e.target.files[0]);
                }}
              />

              {file && audioUrl ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-[#B8FF00]">
                      <Music className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{file.name}</p>
                      <p className="font-mono text-[11px] text-neutral-400 tabular-nums">
                        {(file.size / 1024).toFixed(1)} KB
                        {info
                          ? ` • ${info.durationSec.toFixed(1)}s • ${(info.sampleRate / 1000).toFixed(1)}kHz`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <audio
                    controls
                    src={audioUrl}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearFile();
                    }}
                    className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-neutral-700 bg-black/90 text-neutral-300 transition hover:border-[#B8FF00] hover:text-[#B8FF00]"
                    aria-label="Remove audio"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2.5 py-8 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-[#B8FF00] transition group-hover:scale-105 group-hover:border-[#B8FF00]">
                    <Music className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium text-white">
                    {mode === 'encode'
                      ? 'Select audio file (.WAV, .MP3, .M4A)'
                      : 'Select encrypted .WAV audio file'}
                  </p>
                  <p className="font-mono text-[11px] text-neutral-400">
                    Exports lossless 16-bit PCM WAV • Processed locally
                  </p>
                </div>
              )}
            </div>

            {info && mode === 'encode' && (
              <div className="rounded-2xl border border-neutral-800 bg-black p-4 text-white">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-neutral-400">AUDIO CAPACITY</span>
                  <span className="font-bold text-[#B8FF00] tabular-nums">
                    ~{Math.floor((info.maxChars - 124) / 1.78).toLocaleString()} chars
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="min-w-0 space-y-5 lg:col-span-6">
            {mode === 'encode' && (
              <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-full border border-neutral-800 bg-neutral-950 p-0.5">
                    {(['file', 'text'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setPayloadType(t);
                          setEncodedResult(null);
                          setError(null);
                        }}
                        className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold tracking-widest uppercase transition ${
                          payloadType === t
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
                      ? `${message.length} chars${info ? ` • ${capacityPct.toFixed(2)}%` : ''}`
                      : secretFile
                      ? `${formatSize(secretFile.size)}${maxFileBytes > 0 ? ` / ${formatSize(maxFileBytes)} (${capacityPct.toFixed(1)}%)` : ''}`
                      : maxFileBytes > 0
                      ? `Max ${formatSize(maxFileBytes)}`
                      : 'No file'}
                  </span>
                </div>

                {payloadType === 'text' ? (
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      setEncodedResult(null);
                    }}
                    placeholder="Enter confidential payload..."
                    className="w-full resize-none rounded-xl border border-neutral-800 bg-neutral-950 p-3.5 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-[#B8FF00]"
                  />
                ) : (
                  <div
                    onClick={() => secretFileRef.current?.click()}
                    className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-700 bg-neutral-950 p-4 text-center transition hover:border-[#B8FF00]"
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
                        setEncodedResult(null);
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
                          Tap to select any file to hide (.txt, .pdf, .zip, image)
                        </p>
                        <p className="font-mono text-[10px] text-neutral-500">
                          {maxFileBytes > 0
                            ? `Max file size for this audio: ${formatSize(maxFileBytes)}`
                            : 'Select an audio file to calculate max file size'}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white">
              <div className="mb-2 flex items-center justify-between">
                <label className="font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
                  {mode === 'encode' ? 'Password (Optional)' : 'Password (If Protected)'}
                </label>
                {mode === 'encode' && (
                  <span className="font-mono text-[11px] text-neutral-400">{strength.label}</span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setEncodedResult(null);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && mode === 'decode' && handleDecode()}
                  placeholder={
                    mode === 'encode'
                      ? 'Leave blank for no password, or min 4 chars'
                      : 'Enter password if protected'
                  }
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
              {mode === 'encode' && (
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-neutral-800">
                  <div
                    className={`h-full transition-all ${strength.color}`}
                    style={{ width: `${strength.score}%` }}
                  />
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-black px-4 py-3 text-sm text-rose-400">
                {error}
              </div>
            )}

            {mode === 'encode' ? (
              encodedResult ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <a
                      href={encodedResult.url}
                      download={encodedResult.fileName}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border-2 border-black bg-[#B8FF00] px-5 py-3 text-xs font-bold tracking-wider text-black uppercase shadow-lg transition hover:bg-black hover:text-[#B8FF00] sm:text-sm"
                    >
                      <Download className="h-4 w-4 shrink-0" />
                      Download WAV
                    </a>
                    <button
                      type="button"
                      onClick={() => shareAsDocument(encodedResult.blob, encodedResult.fileName)}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-black px-5 py-3 text-xs font-semibold tracking-wider text-[#B8FF00] uppercase shadow-lg transition hover:bg-neutral-900 sm:text-sm"
                    >
                      <Share2 className="h-4 w-4 shrink-0" />
                      Share as Document
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 px-2 font-mono text-[11px] font-semibold text-black/80 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {encodedResult.capacityUsed.toFixed(3)}% audio capacity used
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Send as .WAV File
                    </span>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleEncode}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-semibold tracking-wider text-[#B8FF00] uppercase shadow-lg transition hover:bg-neutral-900 disabled:opacity-50"
                >
                  {loading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                  {loading ? 'Encoding WAV...' : 'Encrypt & Generate WAV'}
                </button>
              )
            ) : (
              <>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleDecode}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-semibold tracking-wider text-[#B8FF00] uppercase shadow-lg transition hover:bg-neutral-900 disabled:opacity-50"
                >
                  <Unlock className="h-4 w-4" />
                  {loading ? 'Extracting...' : 'Reveal Hidden Message'}
                </button>

                {decodedFile && (
                  <div className="flex flex-col justify-between gap-3 rounded-2xl border border-neutral-800 bg-black p-4 text-white">
                    <FilePreview
                      name={decodedFile.name}
                      type={decodedFile.type}
                      size={decodedFile.size}
                      url={decodedFile.url}
                      blob={decodedFile.blob}
                      tall
                    />
                    <a
                      href={decodedFile.url}
                      download={decodedFile.name}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#B8FF00] px-5 py-2 text-xs font-bold tracking-wider text-black uppercase transition hover:brightness-95"
                    >
                      <Download className="h-4 w-4" />
                      Download Hidden File
                    </a>
                  </div>
                )}

                {decodedText !== null && (
                  <div className="rounded-2xl border border-neutral-800 bg-black p-5 text-white">
                    <div className="mb-3 flex items-center justify-between border-b border-neutral-800 pb-2.5">
                      <span className="font-mono text-[11px] font-medium tracking-widest text-neutral-400 uppercase">
                        Extracted Output
                      </span>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1 rounded-full border border-neutral-700 px-3 py-1 text-xs font-medium text-white transition hover:border-[#B8FF00] hover:text-[#B8FF00]"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-[#B8FF00]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="font-mono text-sm whitespace-pre-wrap text-white">{decodedText}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }
