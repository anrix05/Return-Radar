"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Bell, Clock, FileLock2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { signInSchema, type SignInInput } from "@/lib/validators/auth";
import { ReturnRadarLogo } from "@/components/ui/logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

function GoogleIcon() {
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

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [oauthLoading, setOauthLoading] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
  });

  const onSubmit = async (values: SignInInput) => {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    if (error) {
      showToast(error.message, "error");
      return;
    }
    router.push("/home");
    router.refresh();
  };

  const handleGoogleSignIn = async () => {
    setOauthLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setOauthLoading(false);
      showToast(error.message, "error");
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] lg:grid lg:grid-cols-2">
      {/* Left Brand Panel (Laptop & Desktop) */}
      <aside className="hidden flex-col justify-between bg-[var(--primary)] p-10 text-[var(--on-primary)] lg:flex">
        <div>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 text-caption font-semibold text-[var(--on-primary)]/80 hover:text-[var(--on-primary)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to ReturnRadar
          </Link>
        </div>

        <div className="flex max-w-md flex-col gap-6">
          <div className="inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[var(--bg)]">
              <ReturnRadarLogo variant="mark" size={28} className="[&>span:last-child]:hidden" />
            </div>
            <div>
              <p className="text-title font-bold">
                Return<span className="text-[var(--urgent)]">Radar</span>
              </p>
              <p className="text-caption opacity-80">
                Track. Be Notified. Stay Covered.
              </p>
            </div>
          </div>

          <h2 className="text-heading">
            Never lose track of a return window or warranty again.
          </h2>

          <ul className="flex flex-col gap-3 text-body opacity-90">
            <li className="flex items-center gap-3">
              <Clock className="h-5 w-5 shrink-0 text-[var(--urgent)]" aria-hidden="true" />
              <span>Log any purchase in under 15 seconds</span>
            </li>
            <li className="flex items-center gap-3">
              <Bell className="h-5 w-5 shrink-0 text-[var(--soon)]" aria-hidden="true" />
              <span>9:00 AM email &amp; web push reminders</span>
            </li>
            <li className="flex items-center gap-3">
              <FileLock2 className="h-5 w-5 shrink-0 text-[var(--safe)]" aria-hidden="true" />
              <span>Private invoice &amp; warranty vault</span>
            </li>
          </ul>
        </div>

        <p className="text-caption opacity-70">
          Private by default · Built for everyday purchases
        </p>
      </aside>

      {/* Right Auth Card */}
      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-8 sm:px-8 lg:min-h-0">
        <div className="animate-fade-up flex w-full max-w-md flex-col gap-6">
          <div className="flex items-center justify-between lg:hidden">
            <Link href="/" className="rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]">
              <ReturnRadarLogo variant="mark" size={28} />
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-1 text-caption font-semibold text-[var(--text-muted)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Home
            </Link>
          </div>

          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
            <h1 className="text-heading text-[var(--text)]">Welcome back</h1>
            <p className="mt-1 text-body text-[var(--text-muted)]">
              Sign in to view your upcoming return and warranty deadlines.
            </p>

            <div className="mt-6 flex flex-col gap-4">
              <Button
                variant="secondary"
                fullWidth
                onClick={handleGoogleSignIn}
                disabled={oauthLoading || isSubmitting}
              >
                <GoogleIcon />
                {oauthLoading ? "Redirecting to Google..." : "Continue with Google"}
              </Button>

              <div className="flex items-center gap-3 text-caption text-[var(--text-muted)]">
                <span className="h-px flex-1 bg-[var(--border)]" />
                <span>or sign in with email</span>
                <span className="h-px flex-1 bg-[var(--border)]" />
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  error={errors.email?.message}
                  {...register("email")}
                />
                <Input
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="At least 8 characters"
                  error={errors.password?.message}
                  {...register("password")}
                />
                <Button type="submit" variant="primary" fullWidth disabled={isSubmitting}>
                  {isSubmitting ? "Signing in..." : "Sign in"}
                </Button>
              </form>
            </div>
          </div>

          <p className="text-center text-body text-[var(--text-muted)]">
            New to ReturnRadar?{" "}
            <Link
              href="/signup"
              className="font-semibold text-[var(--text)] underline underline-offset-4"
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
