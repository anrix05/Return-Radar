"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { mapAuthError } from "@/lib/auth-helpers";
import { signUpSchema, type SignUpInput } from "@/lib/validators/auth";
import { AuthLayout } from "@/components/auth/auth-layout";
import {
  AuthDivider,
  AuthFormError,
  GoogleAuthButton,
  PasswordInput,
} from "@/components/auth/auth-primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function SignUpPage() {
  const router = useRouter();
  const [oauthLoading, setOauthLoading] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    mode: "onSubmit",
    reValidateMode: "onBlur",
  });

  const onSubmit = async (values: SignUpInput) => {
    setFormError(null);
    setConfirmationSent(false);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setValue("password", "");
        setFormError(mapAuthError(error).message);
        return;
      }

      if (data.session) {
        router.push("/purchases/new");
        router.refresh();
      } else {
        setConfirmationSent(true);
      }
    } catch (err) {
      setValue("password", "");
      setFormError(mapAuthError(err as { message?: string }).message);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setOauthLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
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
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[var(--text)] underline underline-offset-4 hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] rounded-[4px]"
          >
            Sign in
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] font-bold leading-[36px] text-[var(--text)]">
            Create your account
          </h1>
          <p className="text-body text-[var(--text-muted)]">
            Start tracking in under 15 seconds.
          </p>
        </div>

        <GoogleAuthButton
          loading={oauthLoading}
          disabled={isSubmitting}
          onClick={handleGoogleSignIn}
        />

        <AuthDivider />

        {confirmationSent ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-[10px] border border-[var(--safe)]/40 bg-[var(--safe-tint)] px-3.5 py-3 text-caption font-medium text-[var(--text)]"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--safe)]"
              aria-hidden="true"
            />
            <span>
              Check your inbox to confirm your email address before signing in.
            </span>
          </div>
        ) : (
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
              autoComplete="new-password"
              placeholder="Create a password"
              hint="At least 8 characters."
              error={errors.password?.message}
              {...register("password")}
            />

            <AuthFormError message={formError} />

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
                  <span>Creating account…</span>
                </>
              ) : (
                "Create account"
              )}
            </Button>

            <p className="text-center text-caption text-[var(--text-muted)]">
              By creating an account you agree to the{" "}
              <Link
                href="/terms"
                className="font-medium text-[var(--text)] underline underline-offset-4 hover:text-[var(--text-muted)]"
              >
                Terms
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="font-medium text-[var(--text)] underline underline-offset-4 hover:text-[var(--text-muted)]"
              >
                Privacy policy
              </Link>
              .
            </p>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
