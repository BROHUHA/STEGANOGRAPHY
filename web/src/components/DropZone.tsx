import { ImagePlus, X } from 'lucide-react';
import { useRef, useState } from 'react';

interface DropZoneProps {
  file: File | null;
  previewUrl: string | null;
  dimensions?: { width: number; height: number } | null;
  onSelect: (file: File) => void;
  onClear?: () => void;
  label?: string;
  hint?: string;
}

export function DropZone({
  file,
  previewUrl,
  dimensions,
  onSelect,
  onClear,
  label = 'Drop an image here or tap to browse',
  hint = 'Supports PNG, JPG, BMP, WebP • Processed 100% on-device',
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (files && files[0]) {
      onSelect(files[0]);
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`group relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition-all ${
        dragging
          ? 'border-cyan-400 bg-cyan-500/10'
          : 'border-zinc-300 bg-white hover:border-cyan-500/60 dark:border-zinc-700 dark:bg-zinc-900/60 dark:hover:border-cyan-400/60'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/bmp,image/webp"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {previewUrl && file ? (
        <div className="relative flex flex-col items-center gap-3 p-4">
          <img
            src={previewUrl}
            alt="Preview"
            className="max-h-56 w-auto rounded-xl object-contain shadow-md"
          />
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="max-w-[220px] truncate font-medium text-zinc-800 dark:text-zinc-200">
              {file.name}
            </span>
            {dimensions && (
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 dark:bg-zinc-800">
                {dimensions.width} × {dimensions.height}
              </span>
            )}
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 dark:bg-zinc-800">
              {(file.size / 1024).toFixed(1)} KB
            </span>
          </div>
          {onClear && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              className="absolute top-3 right-3 rounded-full bg-zinc-900/75 p-1.5 text-white transition hover:bg-rose-600"
              aria-label="Remove image"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-500 transition group-hover:scale-105">
            <ImagePlus className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{label}</p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>
        </div>
      )}
    </div>
  );
}
