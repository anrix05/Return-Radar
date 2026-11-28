"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSafeNextPath, mapAuthError } from "@/lib/auth-helpers";
import { signInSchema, type SignInInput } from "@/lib/validators/auth";
import { AuthLayout } from "@/components/auth/auth-layout";
import {
  AuthDivider,
  AuthFormError,
  GoogleAuthButton,
  PasswordInput,
} from "@/components/auth/auth-primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"));
  const notice = searchParams.get("notice");
  const callbackError = searchParams.get("error");

  const [oauthLoading, setOauthLoading] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(
    callbackError === "auth_callback_failed"
      ? "Sign-in could not be completed. Try again."
      : null
  );
  const [showResend, setShowResend] = React.useState(false);
  const [resendMessage, setResendMessage] = React.useState<string | null>(null);
  const [resending, setResending] = React.useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    mode: "onSubmit",
    reValidateMode: "onBlur",
  });

  const onSubmit = async (values: SignInInput) => {
    setFormError(null);
    setShowResend(false);
    setResendMessage(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        const mapped = mapAuthError(error);
        setValue("password", "");
        setFormError(mapped.message);
        setShowResend(mapped.isUnconfirmedEmail);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch (err) {
      const mapped = mapAuthError(err as { message?: string });
      setValue("password", "");
      setFormError(mapped.message);
    }
  };

  const handleResendConfirmation = async () => {
    const email = getValues("email").trim();
    if (!email) return;
    setResending(true);
    setResendMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setResendMessage(mapAuthError(error).message);
      } else {
        setResendMessage("Confirmation email sent. Check your inbox.");
      }
    } finally {
      setResending(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setOauthLoading(true);
    try {
      const supabase = createClient();
      const callbackUrl = new URL(`${window.location.origin}/auth/callback`);
      if (nextPath !== "/home") {
        callbackUrl.searchParams.set("next", nextPath);
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });
      if (error) {
        setOauthLoading(false);
        setFormError(mapAuthError(error).message);
      }
    } catch (err) {
      setOauthLoading(false);
      setFormError(mapAuthError(err as { message?: string }).message);
    }
  };

  return (
    <AuthLayout
      footer={
        <>
          New to ReturnRadar?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[var(--text)] underline underline-offset-4 hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] rounded-[4px]"
          >
            Create an account
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] font-bold leading-[36px] text-[var(--text)]">
            Welcome back
          </h1>
          <p className="text-body text-[var(--text-muted)]">
            Sign in to see your upcoming deadlines.
          </p>
        </div>

        {notice === "password_updated" && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-[10px] border border-[var(--safe)]/40 bg-[var(--safe-tint)] px-3.5 py-3 text-caption font-medium text-[var(--text)]"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--safe)]"
              aria-hidden="true"
            />
            <span>Password updated. Sign in with your new password.</span>
          </div>
        )}

        <GoogleAuthButton
          loading={oauthLoading}
          disabled={isSubmitting}
          onClick={handleGoogleSignIn}
        />

        <AuthDivider />

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-4"
        >
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register("email")}
          />

          <PasswordInput
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            labelRight={
              <Link
                href="/forgot-password"
                className="inline-flex min-h-[44px] items-center text-caption font-medium text-[var(--text)] underline underline-offset-4 hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] rounded-[4px] -my-2"
              >
                Forgot password?
              </Link>
            }
            error={errors.password?.message}
            {...register("password")}
          />

          <AuthFormError
            message={formError}
            action={
              showResend ? (
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={handleResendConfirmation}
                    disabled={resending}
                    className="inline-flex min-h-[44px] w-fit items-center text-caption font-semibold text-[var(--text)] underline underline-offset-4 hover:text-[var(--text-muted)] cursor-pointer disabled:opacity-50"
                  >
                    {resending
                      ? "Sending confirmation email…"
                      : "Resend confirmation email"}
                  </button>
                  {resendMessage && (
                    <span className="text-caption text-[var(--text-muted)]">
                      {resendMessage}
                    </span>
                  )}
                </div>
              ) : undefined
            }
          />

          <Button
            type="submit"
            variant="primary"
            fullWidth
            className="mt-1 h-12"
            disabled={isSubmitting || oauthLoading}
          >
            {isSubmitting ? (
              <>
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                <span>Signing in…</span>
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <AuthLayout>
          <div className="h-[380px]" aria-hidden="true" />
        </AuthLayout>
      }
    >
      <LoginFormContent />
    </React.Suspense>
  );
}
