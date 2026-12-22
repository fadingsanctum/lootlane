import { useRef, useState } from 'react';
import { Image as ImageIcon, Upload } from 'lucide-react';
import { resolveStudioImageSrc, type StudioRuntimeMode } from '../studioApi';

type AssetFolder = 'homepage' | 'rewards' | 'tasks' | 'offers' | 'events';

interface ImageFieldProps<F extends AssetFolder = AssetFolder> {
  label: string;
  folder: F;
  value: string;
  options: string[];
  runtimeMode: StudioRuntimeMode;
  onChange: (nextPath: string) => void;
  onImport: (folder: F, browserFile?: File) => Promise<string | null>;
}

export function ImageField<F extends AssetFolder>({
  label,
  folder,
  value,
  options,
  runtimeMode,
  onChange,
  onImport,
}: ImageFieldProps<F>) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const previewSrc = resolveStudioImageSrc(value, runtimeMode);

  const handlePick = async () => {
    if (runtimeMode === 'electron') {
      setUploading(true);
      try {
        const imported = await onImport(folder);
        if (imported) onChange(imported);
      } finally {
        setUploading(false);
      }
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const imported = await onImport(folder, file);
      if (imported) onChange(imported);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-[#A99E9E]">{label}</label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E9E0DC]/12 bg-[#141214]">
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={label}
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="h-5 w-5 text-[#A99E9E]/50" />
          )}
        </div>

        <div className="flex-1 space-y-1.5 min-w-0">
          <div className="flex flex-wrap gap-2">
            <select
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="studio-input flex-1 min-w-[180px]"
            >
              <option value="">No image selected</option>
              {options.map((path) => (
                <option key={path} value={path}>
                  {path}
                </option>
              ))}
              {value && !options.includes(value) && <option value={value}>{value}</option>}
            </select>
            <button
              type="button"
              disabled={uploading}
              onClick={() => void handlePick()}
              className="studio-btn-ghost inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.avif,.svg,image/*"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
            />
          </div>
          <p className="font-mono-tabular text-[11px] text-[#A99E9E]">
            Saves directly into public/assets/{folder}/ as a local relative path.
          </p>
        </div>
      </div>
    </div>
  );
}
