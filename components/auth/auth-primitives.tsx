"use client";

import * as React from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, type InputProps } from "@/components/ui/input";
import { RadarSpinner } from "@/components/ui/radar-spinner";

export function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function GoogleAuthButton({
  loading,
  disabled,
  onClick,
}: {
  loading: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      fullWidth
      className="h-12"
      onClick={onClick}
      disabled={loading || disabled}
    >
      {loading ? (
        <RadarSpinner size="sm" />
      ) : (
        <GoogleMark />
      )}
      <span>{loading ? "Redirecting to Google…" : "Continue with Google"}</span>
    </Button>
  );
}

export function AuthDivider() {
  return (
    <div className="relative flex items-center py-1">
      <div className="w-full border-t border-[var(--border)]" />
      <span className="shrink-0 bg-[var(--surface)] px-3 text-caption text-[var(--text-muted)]">
        or continue with email
      </span>
      <div className="w-full border-t border-[var(--border)]" />
    </div>
  );
}

export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  Omit<InputProps, "type" | "endAdornment">
>((props, ref) => {
  const [visible, setVisible] = React.useState(false);

  return (
    <Input
      ref={ref}
      type={visible ? "text" : "password"}
      endAdornment={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[10px] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      }
      {...props}
    />
  );
});
PasswordInput.displayName = "PasswordInput";

export function AuthFormError({
  message,
  action,
}: {
  message: string | null;
  action?: React.ReactNode;
}) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-[10px] border border-[var(--urgent)] bg-[var(--urgent-tint)] px-3.5 py-3 text-caption font-medium text-[var(--text)]"
    >
      <div className="flex items-start gap-2">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--urgent)]"
          aria-hidden="true"
        />
        <span>{message}</span>
      </div>
      {action}
    </div>
  );
}

