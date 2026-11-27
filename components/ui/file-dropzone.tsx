"use client";

import * as React from "react";
import { Upload, FileText, X } from "lucide-react";
import { cn } from "@/lib/utils";

const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface FileDropzoneProps {
  label?: string;
  file?: File | null;
  onFileSelect: (file: File | null) => void;
  error?: string;
  disabled?: boolean;
}

export function FileDropzone({
  label = "Invoice or warranty document",
  file = null,
  onFileSelect,
  error,
  disabled = false,
}: FileDropzoneProps) {
  const inputId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);

  const validateAndSelect = (selected: File | null) => {
    setLocalError(null);
    if (!selected) {
      onFileSelect(null);
      return;
    }
    if (!ACCEPTED_TYPES.includes(selected.type as (typeof ACCEPTED_TYPES)[number])) {
      setLocalError("Only JPG, PNG, WebP, or PDF files are allowed.");
      return;
    }
    if (selected.size > MAX_SIZE_BYTES) {
      setLocalError("File must be 10 MB or smaller.");
      return;
    }
    onFileSelect(selected);
  };

  const displayError = error ?? localError;

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={inputId}
        className="text-caption font-semibold text-[var(--text)]"
      >
        {label}
      </label>

      {file ? (
        <div className="flex min-h-[56px] items-center justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <FileText
              className="h-5 w-5 shrink-0 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="truncate text-body font-medium text-[var(--text)]">
                {file.name}
              </p>
              <p className="text-caption text-[var(--text-muted)]">
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => validateAndSelect(null)}
            disabled={disabled}
            aria-label="Remove selected file"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-[var(--text-muted)] hover:bg-[var(--bg)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (disabled) return;
            const dropped = e.dataTransfer.files?.[0] ?? null;
            validateAndSelect(dropped);
          }}
          className={cn(
            "flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed bg-[var(--surface)] px-4 py-3 text-center transition-colors",
            dragActive
              ? "border-[var(--primary)] bg-[var(--bg)]"
              : displayError
              ? "border-[var(--urgent)]"
              : "border-[var(--border)]",
            disabled && "opacity-50"
          )}
        >
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            disabled={disabled}
            className="sr-only"
            onChange={(e) => {
              const selected = e.target.files?.[0] ?? null;
              validateAndSelect(selected);
              e.target.value = "";
            }}
          />
          <Upload
            className="h-5 w-5 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center justify-center gap-1 text-caption text-[var(--text-muted)]">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="min-h-[44px] px-2 font-semibold text-[var(--text)] underline underline-offset-4 cursor-pointer rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            >
              Choose a file
            </button>
            <span>or drag and drop</span>
          </div>
          <p className="text-caption text-[var(--text-muted)]">
            JPG, PNG, WebP, or PDF up to 10 MB
          </p>
        </div>
      )}

      {displayError && (
        <p role="alert" className="text-caption font-medium text-[var(--text)]">
          <span
            className="mr-1 inline-block h-2 w-2 rounded-full bg-[var(--urgent)] align-middle"
            aria-hidden="true"
          />
          {displayError}
        </p>
      )}
    </div>
  );
}

