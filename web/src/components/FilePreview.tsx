import { FileText } from 'lucide-react';
import { useEffect, useState } from 'react';

interface FilePreviewProps {
  name: string;
  type: string;
  size: number;
  url: string;
  blob?: Blob;
  tall?: boolean;
}

export function FilePreview({ name, type, size, url, blob, tall = false }: FilePreviewProps) {
  const [loadedSnippet, setLoadedSnippet] = useState<{ blob: Blob; text: string } | null>(null);
  const lowerName = name.toLowerCase();
  const isImage = type.startsWith('image/');
  const isPdf = type === 'application/pdf' || lowerName.endsWith('.pdf');
  const isAudio = type.startsWith('audio/');
  const isVideo = type.startsWith('video/');
  const isText =
    type.startsWith('text/') ||
    type === 'application/json' ||
    /\.(txt|md|json|csv|xml|log|js|ts|py|html|css)$/i.test(lowerName);

  useEffect(() => {
    if (!isText || !blob) return;
    let cancelled = false;
    blob
      .slice(0, 2000)
      .text()
      .then((text) => {
        if (!cancelled) setLoadedSnippet({ blob, text });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isText, blob]);

  const textSnippet = isText && blob && loadedSnippet?.blob === blob ? loadedSnippet.text : null;

  return (
    <div className="flex w-full flex-1 flex-col justify-between gap-2.5">
      {isImage && (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-neutral-800 bg-black p-2">
          <img
            src={url}
            alt={name}
            className={`w-full rounded object-contain ${tall ? 'max-h-72' : 'max-h-40'}`}
          />
        </div>
      )}

      {isPdf && (
        <iframe
          src={url}
          title={name}
          className={`w-full flex-1 rounded-lg border border-neutral-800 bg-white ${
            tall ? 'min-h-[260px]' : 'h-44'
          }`}
        />
      )}

      {isAudio && (
        <div className="flex flex-1 items-center">
          <audio
            controls
            src={url}
            onClick={(e) => e.stopPropagation()}
            className="w-full"
          />
        </div>
      )}

      {isVideo && (
        <video
          controls
          src={url}
          onClick={(e) => e.stopPropagation()}
          className={`w-full flex-1 rounded-lg border border-neutral-800 bg-black ${
            tall ? 'max-h-72' : 'max-h-44'
          }`}
        />
      )}

      {isText && textSnippet !== null && (
        <pre
          className={`w-full flex-1 overflow-auto rounded-lg border border-neutral-800 bg-black p-3 text-left font-mono text-[11px] whitespace-pre-wrap text-neutral-300 ${
            tall ? 'max-h-72 min-h-[180px]' : 'max-h-36'
          }`}
        >
          {textSnippet}
          {size > 2000 ? '\n…' : ''}
        </pre>
      )}

      {!isImage && !isPdf && !isAudio && !isVideo && textSnippet === null && (
        <div className="flex items-center justify-center gap-2.5 rounded-lg border border-neutral-800 bg-black px-3 py-4 text-neutral-300">
          <FileText className="h-5 w-5 shrink-0 text-[#B8FF00]" />
          <span className="truncate font-mono text-xs">{type || 'application/octet-stream'}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-neutral-400">
        <span className="truncate font-medium text-white">{name}</span>
        <span className="shrink-0 tabular-nums">{(size / 1024).toFixed(1)} KB</span>
      </div>
    </div>
  );
}
