"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { mapAuthError } from "@/lib/auth-helpers";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/validators/auth";
import { AuthLayout } from "@/components/auth/auth-layout";
import { AuthFormError } from "@/components/auth/auth-primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onSubmit",
    reValidateMode: "onBlur",
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setFormError(null);
    setSubmitted(false);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        values.email,
        {
          redirectTo: `${window.location.origin}/reset-password`,
        }
      );

      if (error) {
        const mapped = mapAuthError(error);
        if (
          mapped.message.includes("Too many") ||
          mapped.message.includes("Couldn't reach")
        ) {
          setFormError(mapped.message);
          return;
        }
      }

      setSubmitted(true);
    } catch (err) {
      setFormError(mapAuthError(err as { message?: string }).message);
    }
  };

  return (
    <AuthLayout
      footer={
        <>
          Remember your password?{" "}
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
            Reset your password
          </h1>
          <p className="text-body text-[var(--text-muted)]">
            Enter your email and we will send you a reset link.
          </p>
        </div>

        {submitted ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-[10px] border border-[var(--safe)]/40 bg-[var(--safe-tint)] px-3.5 py-3 text-caption font-medium text-[var(--text)]"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--safe)]"
              aria-hidden="true"
            />
            <span>
              If an account exists for that email, we&apos;ve sent a reset link.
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

            <AuthFormError message={formError} />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              className="mt-1 h-12"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Sending reset link…</span>
                </>
              ) : (
                "Send reset link"
              )}
            </Button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
