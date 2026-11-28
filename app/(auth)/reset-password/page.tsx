"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { mapAuthError } from "@/lib/auth-helpers";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/lib/validators/auth";
import { AuthLayout } from "@/components/auth/auth-layout";
import {
  AuthFormError,
  PasswordInput,
} from "@/components/auth/auth-primitives";
import { Button } from "@/components/ui/button";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onSubmit",
    reValidateMode: "onBlur",
  });

  const onSubmit = async (values: ResetPasswordInput) => {
    setFormError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });

      if (error) {
        setValue("password", "");
        const mapped = mapAuthError(error);
        setFormError(
          mapped.message.includes("That email or password")
            ? "Your reset link has expired or is invalid. Request a new one."
            : mapped.message
        );
        return;
      }

      router.push("/login?notice=password_updated");
      router.refresh();
    } catch (err) {
      setValue("password", "");
      setFormError(mapAuthError(err as { message?: string }).message);
    }
  };

  return (
    <AuthLayout
      footer={
        <>
          Back to{" "}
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
            Set a new password
          </h1>
          <p className="text-body text-[var(--text-muted)]">
            Choose a new password for your account.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-4"
        >
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            placeholder="Create a new password"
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
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                <span>Updating password…</span>
              </>
            ) : (
              "Update password"
            )}
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
}
