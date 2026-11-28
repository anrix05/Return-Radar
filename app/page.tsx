import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  Bell,
  Clock,
  FileLock2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ReturnRadarLogo } from "@/components/ui/logo";
import { HeroRadarVisual } from "@/components/landing/hero-radar";
import { KeepTheBillIllustration } from "@/components/landing/keep-the-bill-illustration";
import {
  FadeUpSection,
  FaqAccordion,
  MobileLandingMenu,
  StickyHeader,
  type FaqItem,
} from "@/components/landing/landing-interactive";

export const metadata: Metadata = {
  metadataBase: new URL("https://returnradar.anrix.tech"),
  title: "ReturnRadar | Never lose track of a return window or warranty",
  description:
    "Add a purchase in under 15 seconds, keep invoices private, and get 9:00 AM email and web push reminders before return or warranty deadlines pass.",
};

const FEATURES = [
  {
    icon: Clock,
    title: "Returns-first dashboard",
    description:
      "Short return and replacement windows stay at the top so nothing quietly expires.",
  },
  {
    icon: Sparkles,
    title: "15-second capture and presets",
    description:
      "Pick a seller and category to preview typical return windows, or set your own dates.",
  },
  {
    icon: FileLock2,
    title: "Private invoice vault",
    description:
      "Store JPG, PNG, WebP or PDF invoices privately, shared only through links that expire in 60 seconds.",
  },
  {
    icon: Bell,
    title: "9:00 AM reminders",
    description:
      "Reminders 3 days and 1 day before a return deadline and on the day itself, plus 30 and 7 days before a warranty ends.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Add a purchase in 15 seconds",
    description:
      "Enter the product, seller, price and date. Attach your invoice photo or PDF if you have it.",
  },
  {
    step: "02",
    title: "Get reminded before it closes",
    description:
      "ReturnRadar sends email and push reminders at 9:00 AM in your timezone.",
  },
  {
    step: "03",
    title: "Mark returned or kept",
    description:
      "Returning cancels the remaining return alerts. Keeping marks the return done while warranty tracking continues.",
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Is ReturnRadar free to use?",
    answer: "Yes, ReturnRadar is free to use.",
  },
  {
    question: "Are my invoices and purchase details private?",
    answer:
      "Yes. Your data is visible only to you. Invoices are stored in a private vault and opened through links that expire after 60 seconds. You can delete your account and all your data from Settings.",
  },
  {
    question: "How do seller policy presets work?",
    answer:
      "When you pick a seller and category, ReturnRadar suggests a typical return window and warranty length. Policies vary, so every date is editable and we ask you to verify it with the seller.",
  },
  {
    question: "Can I customize when reminders are sent?",
    answer:
      "Yes. By default you get reminders at 9:00 AM in your timezone: 3 days, 1 day and on the day for returns, and 30 and 7 days for warranties. You can change the schedule in Settings.",
  },
  {
    question: "Does it work on my phone?",
    answer:
      "Yes. ReturnRadar is an installable web app. Add it to your home screen for push reminders.",
  },
];

const CONTAINER_CLASS = "mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-8";

async function getServerSignedIn(): Promise<boolean> {
  await connection();
  try {
    const supabase = await createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return Boolean(session?.user);
  } catch {
    return false;
  }
}

async function NavAuthActions({ mobile = false }: { mobile?: boolean }) {
  const signedIn = await getServerSignedIn();

  if (signedIn) {
    return (
      <Link href="/home" className={mobile ? "w-full" : undefined}>
        <Button variant="primary" fullWidth={mobile}>
          Dashboard
        </Button>
      </Link>
    );
  }

  return (
    <div
      className={
        mobile
          ? "flex flex-col gap-2"
          : "flex items-center gap-2"
      }
    >
      <Link
        href="/login"
        className={
          mobile
            ? "flex min-h-[44px] w-full items-center justify-center rounded-[10px] px-3 text-body font-medium text-[var(--text)] hover:bg-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            : "inline-flex min-h-[44px] items-center rounded-[10px] px-3 text-body font-medium text-[var(--text)] hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
        }
      >
        Log in
      </Link>
      <Link href="/signup" className={mobile ? "w-full" : undefined}>
        <Button variant="primary" fullWidth={mobile}>
          Get started
        </Button>
      </Link>
    </div>
  );
}

async function AddPurchaseCta({
  label,
  inverted = false,
}: {
  label?: string;
  inverted?: boolean;
}) {
  const signedIn = await getServerSignedIn();
  const href = signedIn ? "/purchases/new" : "/signup";
  const buttonLabel =
    label ?? (signedIn ? "Add a purchase" : "Add your first purchase");

  return (
    <Link href={href} className="shrink-0">
      <Button
        variant={inverted ? "secondary" : "primary"}
        className={
          inverted
            ? "border-transparent bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface)]"
            : undefined
        }
      >
        {buttonLabel}
      </Button>
    </Link>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg)] text-[var(--text)]">
      {/* 4.1 Top Navigation */}
      <StickyHeader>
        <div className={`relative flex items-center justify-between gap-4 py-3 ${CONTAINER_CLASS}`}>
          <Link
            href="/"
            className="flex min-h-[44px] items-center rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          >
            <ReturnRadarLogo variant="mark" size={28} />
          </Link>

          <nav
            aria-label="Landing sections"
            className="hidden items-center gap-6 text-body text-[var(--text-muted)] md:flex"
          >
            <a
              href="#features"
              className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] rounded-[10px]"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] rounded-[10px]"
            >
              How it works
            </a>
            <a
              href="#faq"
              className="inline-flex min-h-[44px] items-center px-1 hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] rounded-[10px]"
            >
              FAQ
            </a>
          </nav>

          <div className="hidden md:flex md:min-w-[196px] md:justify-end">
            <React.Suspense
              fallback={<div className="h-[44px] w-[196px]" aria-hidden="true" />}
            >
              <NavAuthActions />
            </React.Suspense>
          </div>

          <MobileLandingMenu
            authSlot={
              <React.Suspense
                fallback={<div className="h-[44px]" aria-hidden="true" />}
              >
                <NavAuthActions mobile />
              </React.Suspense>
            }
          />
        </div>
      </StickyHeader>

      <main className="flex flex-col gap-16 pb-16 lg:gap-24 lg:pb-24">
        {/* 4.2 Hero */}
        <section
          className={`grid items-center gap-8 pt-8 md:grid-cols-[1.22fr_1fr] md:pt-10 lg:gap-12 lg:pt-12 ${CONTAINER_CLASS}`}
        >
          <div className="flex flex-col items-start gap-5">
            <h1 className="text-[clamp(40px,6vw,64px)] font-bold leading-[1.05] tracking-[-0.02em] text-[var(--text)]">
              Never lose track of a{" "}
              <span className="text-[var(--urgent)]">return window</span>{" "}
              again.
            </h1>

            <p className="max-w-[65ch] text-[18px] leading-[28px] text-[var(--text-muted)]">
              Add a purchase in under 15 seconds. ReturnRadar keeps your
              invoices private and reminds you before every return and warranty
              deadline passes.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <React.Suspense
                fallback={
                  <div className="h-[44px] w-[212px]" aria-hidden="true" />
                }
              >
                <AddPurchaseCta />
              </React.Suspense>
              <a
                href="#how-it-works"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-1 text-body font-medium text-[var(--text)] hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
              >
                See how it works
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <p className="text-[12px] leading-[16px] text-[var(--text-muted)]">
              Private by default. Email and push reminders.
            </p>
          </div>

          <HeroRadarVisual />
        </section>

        {/* 4.3 Works-with line */}
        <section>
          <div className={CONTAINER_CLASS}>
            <div className="flex items-center gap-4">
              <span className="h-px flex-1 bg-[var(--border)]" aria-hidden="true" />
              <p className="text-center text-overline text-[var(--text-muted)]">
                Works with purchases from any store
              </p>
              <span className="h-px flex-1 bg-[var(--border)]" aria-hidden="true" />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-3 text-center sm:flex sm:items-center sm:justify-center sm:gap-12 lg:gap-16">
              {["Amazon", "Flipkart", "Myntra", "Croma"].map((store) => (
                <span
                  key={store}
                  className="text-[20px] font-medium leading-[28px] text-[var(--text-muted)]"
                >
                  {store}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 4.4 Problem and solution */}
        <section className={CONTAINER_CLASS}>
          <FadeUpSection>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex h-full flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
                <span className="text-overline text-[var(--text-muted)]">
                  The problem
                </span>
                <h2 className="text-title text-[var(--text)]">
                  Return windows close quietly. Invoices disappear.
                </h2>
                <p className="max-w-[560px] text-body text-[var(--text-muted)]">
                  You buy something online, and by the time you notice an issue
                  the return window has closed. Months later a warranty claim
                  fails because the invoice is buried in your email.
                </p>
              </div>

              <div className="flex h-full flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
                <span className="text-overline text-[var(--urgent)]">
                  The solution
                </span>
                <h2 className="text-title text-[var(--text)]">
                  One calm place for every deadline.
                </h2>
                <p className="max-w-[560px] text-body text-[var(--text-muted)]">
                  Log a purchase in seconds, see return and warranty countdowns
                  at a glance, attach the invoice privately, and get a reminder
                  at 9:00 AM before a window closes.
                </p>
              </div>
            </div>
          </FadeUpSection>
        </section>

        {/* 4.5 Keep it simple */}
        <section
          id="product-preview"
          className={CONTAINER_CLASS}
        >
          <FadeUpSection>
            <div className="grid items-center gap-10 md:grid-cols-2 lg:gap-16">
              <div className="flex flex-col items-start gap-4">
                <span className="text-overline text-[var(--text-muted)]">
                  Keep it simple
                </span>
                <h2 className="text-[26px] font-bold leading-[32px] text-[var(--text)] md:text-[32px] md:leading-[40px]">
                  Keep the bill. Beat the deadline.
                </h2>
                <p className="max-w-[65ch] text-body text-[var(--text-muted)]">
                  Store the invoice with the purchase and let ReturnRadar watch
                  the clock for you.
                </p>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-1 text-body font-medium text-[var(--text)] hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
                >
                  See how it works
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>

              <KeepTheBillIllustration />
            </div>
          </FadeUpSection>
        </section>

        {/* 4.6 Features */}
        <section id="features" className={CONTAINER_CLASS}>
          <FadeUpSection>
            <div className="mb-8 flex flex-col gap-1">
              <span className="text-overline text-[var(--text-muted)]">
                Features
              </span>
              <h2 className="text-[26px] font-bold leading-[32px] text-[var(--text)] md:text-[32px] md:leading-[40px]">
                Focused on what actually matters
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="flex h-full flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--bg)] text-[var(--text)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-title text-[var(--text)]">
                      {feat.title}
                    </h3>
                    <p className="text-caption text-[var(--text-muted)]">
                      {feat.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </FadeUpSection>
        </section>

        {/* 4.7 How it works */}
        <section
          id="how-it-works"
          className={CONTAINER_CLASS}
        >
          <FadeUpSection>
            <div className="mb-8 flex flex-col gap-1">
              <span className="text-overline text-[var(--text-muted)]">
                How it works
              </span>
              <h2 className="text-[26px] font-bold leading-[32px] text-[var(--text)] md:text-[32px] md:leading-[40px]">
                Three steps, zero chore
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {STEPS.map((item) => (
                <div
                  key={item.step}
                  className="flex h-full flex-col gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                  <span className="text-display text-[var(--urgent)]">
                    {item.step}
                  </span>
                  <h3 className="text-title text-[var(--text)]">
                    {item.title}
                  </h3>
                  <p className="text-body text-[var(--text-muted)]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </FadeUpSection>
        </section>

        {/* 4.8 FAQ */}
        <section id="faq" className={CONTAINER_CLASS}>
          <FadeUpSection>
            <div className="grid items-start gap-8 md:grid-cols-[0.75fr_1.45fr] lg:gap-12">
              <div className="flex flex-col gap-1 md:sticky md:top-24">
                <span className="text-overline text-[var(--text-muted)]">FAQ</span>
                <h2 className="text-[26px] font-bold leading-[32px] text-[var(--text)] md:text-[32px] md:leading-[40px]">
                  Common questions
                </h2>
              </div>

              <div className="w-full">
                <FaqAccordion items={FAQ_ITEMS} />
              </div>
            </div>
          </FadeUpSection>
        </section>

        {/* 4.9 Final CTA */}
        <section className={CONTAINER_CLASS}>
          <FadeUpSection>
            <div className="flex flex-col items-start justify-between gap-6 rounded-[12px] bg-[var(--primary)] p-8 text-[var(--on-primary)] md:flex-row md:items-center md:p-10">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 opacity-80">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span className="text-overline">Private by default</span>
                </div>
                <h2 className="text-[26px] font-bold leading-[32px] md:text-[32px] md:leading-[40px]">
                  Don&apos;t let the next return window slip by.
                </h2>
                <p className="max-w-[65ch] text-body opacity-85">
                  Add your first purchase in under 15 seconds.
                </p>
              </div>
              <React.Suspense
                fallback={
                  <div className="h-[44px] w-[212px] shrink-0" aria-hidden="true" />
                }
              >
                <AddPurchaseCta inverted />
              </React.Suspense>
            </div>
          </FadeUpSection>
        </section>
      </main>

      {/* 4.10 Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-10">
        <div className={`flex flex-col gap-6 ${CONTAINER_CLASS}`}>
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
            <div className="flex flex-col gap-1.5">
              <Link
                href="/"
                className="inline-flex min-h-[44px] w-fit items-center rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
              >
                <ReturnRadarLogo variant="mark" size={24} />
              </Link>
              <p className="text-caption text-[var(--text-muted)]">
                Track. Be Notified. Stay Covered.
              </p>
            </div>

            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-6 gap-y-2 text-caption font-medium text-[var(--text-muted)]"
            >
              <a
                href="#features"
                className="inline-flex min-h-[44px] items-center hover:text-[var(--text)]"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                className="inline-flex min-h-[44px] items-center hover:text-[var(--text)]"
              >
                How it works
              </a>
              <a
                href="#faq"
                className="inline-flex min-h-[44px] items-center hover:text-[var(--text)]"
              >
                FAQ
              </a>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center hover:text-[var(--text)]"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="inline-flex min-h-[44px] items-center hover:text-[var(--text)]"
              >
                Get started
              </Link>
              <Link
                href="/privacy"
                className="inline-flex min-h-[44px] items-center hover:text-[var(--text)]"
              >
                Privacy policy
              </Link>
              <Link
                href="/terms"
                className="inline-flex min-h-[44px] items-center hover:text-[var(--text)]"
              >
                Terms
              </Link>
            </nav>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t border-[var(--border)] pt-5 text-caption text-[var(--text-muted)] sm:flex-row sm:items-center">
            <span>© 2026 ReturnRadar. All rights reserved.</span>
            <span>
              Brand names mentioned belong to their owners. ReturnRadar is not
              affiliated with them.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
