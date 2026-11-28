export interface AuthErrorResult {
  message: string;
  isUnconfirmedEmail: boolean;
}

/**
 * Validates a `next` redirect path to prevent open redirects.
 * Only relative paths starting with a single `/` (and not `//`, `/\`, or protocol URLs)
 * are accepted; everything else falls back to `fallback` (`/home`).
 */
export function getSafeNextPath(
  next?: string | null,
  fallback = "/home"
): string {
  if (!next || typeof next !== "string") return fallback;
  const trimmed = next.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (/[\x00-\x1f\\]/.test(trimmed)) return fallback;

  try {
    const parsed = new URL(trimmed, "https://returnradar.anrix.tech");
    if (parsed.origin !== "https://returnradar.anrix.tech") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Maps Supabase auth errors to plain-language user-facing messages
 * without leaking whether an account exists.
 */
export function mapAuthError(
  error: { message?: string; status?: number; code?: string } | null | undefined
): AuthErrorResult {
  const raw = (error?.message ?? "").toLowerCase();
  const code = (error?.code ?? "").toLowerCase();
  const status = error?.status;

  if (
    status === 429 ||
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    raw.includes("rate limit") ||
    raw.includes("too many")
  ) {
    return {
      message: "Too many attempts. Wait a minute and try again.",
      isUnconfirmedEmail: false,
    };
  }

  if (
    code === "email_not_confirmed" ||
    raw.includes("email not confirmed")
  ) {
    return {
      message: "Confirm your email first. Check your inbox.",
      isUnconfirmedEmail: true,
    };
  }

  if (
    raw.includes("failed to fetch") ||
    raw.includes("network") ||
    raw.includes("fetcherror") ||
    raw.includes("econnrefused") ||
    raw.includes("timeout")
  ) {
    return {
      message:
        "Couldn't reach the server. Check your connection and try again.",
      isUnconfirmedEmail: false,
    };
  }

  return {
    message: "That email or password doesn't look right. Try again.",
    isUnconfirmedEmail: false,
  };
}
