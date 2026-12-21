"use client";

import { useRef, useState } from "react";
import { FileUp, FileText, X } from "lucide-react";

const inputClass =
  "h-10 w-full rounded-xl border border-[#262626] bg-[#0F0F10] px-4 text-sm text-white outline-none transition placeholder:text-[#52525B] hover:border-[#3F3F46] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#2563EB]/15";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export const ACCEPTED_FILE_TYPES =
  ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";

export function isAcceptedFile(file: File): boolean {
  const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
  ];

  const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

  return (
    allowedTypes.includes(file.type) ||
    allowedExtensions.includes(extension)
  );
}

interface FileFieldProps {
  id: string;
  label: string;
  hint?: string;
  required?: boolean;
  onFileSelected: (file: File | null) => void;
  error?: string;
}

export default function FileField({
  id,
  label,
  hint,
  required,
  onFileSelected,
  error,
}: FileFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [localError, setLocalError] = useState("");

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setLocalError("");

    if (!file) {
      setFileName(null);
      onFileSelected(null);
      return;
    }

    if (!isAcceptedFile(file)) {
      setLocalError("Only JPG, PNG, WEBP images or PDF files are allowed.");
      setFileName(null);
      onFileSelected(null);
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setLocalError("File is too large. Maximum size is 10 MB.");
      setFileName(null);
      onFileSelected(null);
      event.target.value = "";
      return;
    }

    setFileName(file.name);
    onFileSelected(file);
  }

  function clearFile() {
    setFileName(null);
    setLocalError("");
    onFileSelected(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  const displayError = error || localError;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-[#E4E4E7]">
        {label}
        {required && <span className="ml-0.5 text-red-400">*</span>}
      </label>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        onChange={handleChange}
        className="sr-only"
      />

      {fileName ? (
        <div className="flex h-10 items-center justify-between rounded-xl border border-[#2563EB]/40 bg-[#2563EB]/5 px-4">
          <span className="flex min-w-0 items-center gap-2 text-sm text-white">
            <FileText size={16} className="shrink-0 text-[#60A5FA]" />
            <span className="truncate">{fileName}</span>
          </span>
          <button
            type="button"
            onClick={clearFile}
            aria-label="Remove file"
            className="ml-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#71717A] transition hover:bg-white/5 hover:text-white"
          >
            <X size={15} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`${inputClass} flex items-center gap-2 text-left text-[#A1A1AA]`}
        >
          <FileUp size={16} className="shrink-0 text-[#71717A]" />
          <span className="truncate">Choose file — JPG, PNG, WEBP or PDF (max 10 MB)</span>
        </button>
      )}

      {hint && !displayError && (
        <p className="mt-1 text-xs text-zinc-500">{hint}</p>
      )}
      {displayError && (
        <p className="mt-1 text-xs text-red-400">{displayError}</p>
      )}
    </div>
  );
}
