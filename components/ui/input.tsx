import * as React from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  labelRight?: React.ReactNode;
  endAdornment?: React.ReactNode;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      labelRight,
      endAdornment,
      error,
      hint,
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    const hintId = hint ? `${inputId}-hint` : undefined;

    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={inputId}
            className="text-caption font-semibold text-[var(--text)]"
          >
            {label}
          </label>
          {labelRight}
        </div>
        <div className="relative flex items-center">
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={
              [errorId, hintId].filter(Boolean).join(" ") || undefined
            }
            className={cn(
              "min-h-[44px] w-full rounded-[10px] border bg-[var(--surface)] px-3 py-2 text-body text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50",
              error ? "border-[var(--urgent)]" : "border-[var(--border)]",
              Boolean(endAdornment) && "pr-12",
              className
            )}
            {...props}
          />
          {endAdornment && (
            <div className="absolute right-0.5 flex items-center">
              {endAdornment}
            </div>
          )}
        </div>
        {hint && (
          <p id={hintId} className="text-caption text-[var(--text-muted)]">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1.5 text-caption font-medium text-[var(--text)]"
          >
            <AlertCircle
              className="h-4 w-4 shrink-0 text-[var(--urgent)]"
              aria-hidden="true"
            />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";
