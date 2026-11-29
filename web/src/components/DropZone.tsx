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
      className={`group relative cursor-pointer overflow-hidden rounded-2xl border transition-all ${
        dragging
          ? 'border-[#B8FF00] bg-neutral-900'
          : 'border-neutral-800 bg-black text-white hover:border-neutral-600'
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
        <div className="relative flex min-w-0 flex-col gap-3 p-3.5 sm:p-4">
          <div className="flex items-center justify-center overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950 p-2.5 sm:p-3">
            <img
              src={previewUrl}
              alt="Preview"
              className="h-auto max-h-44 w-full object-contain sm:max-h-52"
            />
          </div>
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-neutral-800 pt-2.5 font-mono text-[11px] text-neutral-400">
            <span className="min-w-0 flex-1 truncate font-medium text-white">
              {file.name}
            </span>
            <div className="flex items-center gap-3 tabular-nums">
              {dimensions && (
                <span className="text-[#B8FF00]">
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
              className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-neutral-700 bg-black/90 text-neutral-300 transition hover:border-[#B8FF00] hover:text-[#B8FF00]"
              aria-label="Remove image"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-12 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-800 bg-neutral-950 text-[#B8FF00] transition group-hover:scale-105 group-hover:border-[#B8FF00]">
            <ImagePlus className="h-5 w-5" />
          </div>
          <p className="mt-1 text-sm font-medium text-white">{label}</p>
          <p className="font-mono text-[11px] text-neutral-400">{hint}</p>
        </div>
      )}
    </div>
  );
}
