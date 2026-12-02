import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { CloudUpload } from "lucide-react";
import { cn } from "../../lib/utils";

export function ResumeDropzone({
  onFilesSelected,
  disabled = false,
}: {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    onFilesSelected(Array.from(event.dataTransfer.files));
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
        dragging ? "border-brand-400 bg-brand-50" : "border-slate-300 bg-slate-50/60",
        disabled && "opacity-60",
      )}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm ring-1 ring-slate-200">
        <CloudUpload className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-medium text-slate-800">
        Drag resumes here, or choose files
      </p>
      <p className="mt-1 text-xs text-slate-500">PDF or DOCX · up to 5 MB per file</p>

      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="mt-4 inline-flex h-9 items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed"
      >
        Browse files
      </button>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.docx"
        className="hidden"
        onChange={(event) => {
          if (event.target.files) onFilesSelected(Array.from(event.target.files));
          event.target.value = "";
        }}
      />
    </div>
  );
}
