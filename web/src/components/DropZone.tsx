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
  label = 'Select or drop cover image',
  hint = 'PNG, JPG, BMP, WebP • Processed locally',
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
      className={`group relative cursor-pointer overflow-hidden rounded-lg border transition-colors ${
        dragging
          ? 'border-red-600 bg-red-600/5'
          : 'border-neutral-200 bg-white hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900/40 dark:hover:border-neutral-600'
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
        <div className="relative flex flex-col gap-3 p-4">
          <div className="flex items-center justify-center rounded-md border border-neutral-100 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-950">
            <img
              src={previewUrl}
              alt="Preview"
              className="max-h-52 w-auto object-contain"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-2.5 font-mono text-[11px] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
            <span className="max-w-[200px] truncate font-medium text-neutral-900 dark:text-neutral-100">
              {file.name}
            </span>
            <div className="flex items-center gap-3 tabular-nums">
              {dimensions && (
                <span>
                  {dimensions.width}×{dimensions.height}
                </span>
              )}
              <span>{(file.size / 1024).toFixed(1)} KB</span>
            </div>
          </div>
          {onClear && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-md border border-neutral-200 bg-white/90 text-neutral-700 transition hover:border-red-600 hover:text-red-600 dark:border-neutral-700 dark:bg-neutral-900/90 dark:text-neutral-300"
              aria-label="Remove image"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-neutral-200 bg-neutral-50 text-neutral-700 transition group-hover:border-neutral-900 group-hover:text-neutral-950 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:group-hover:border-neutral-500 dark:group-hover:text-white">
            <ImagePlus className="h-5 w-5" />
          </div>
          <p className="mt-1 text-sm font-medium">{label}</p>
          <p className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">{hint}</p>
        </div>
      )}
    </div>
  );
}
