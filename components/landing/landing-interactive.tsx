"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FadeUpSection({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-200 ease-out ${
        visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function ScrollReveal({
  children,
  className,
}: {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export function Tilt3DCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("h-full", className)}>{children}</div>;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <div className="flex flex-col gap-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.question}
            className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] transition-colors"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-body font-semibold text-[var(--text)] cursor-pointer rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={cn(
                  "h-5 w-5 shrink-0 text-[var(--text-muted)] transition-transform duration-200",
                  isOpen && "rotate-180"
                )}
                aria-hidden="true"
              />
            </button>
            <div
              className={cn(
                "grid transition-all duration-200 ease-out",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-4 text-body text-[var(--text-muted)]">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function LandingCtaGroup({
  variant,
}: {
  variant: "nav" | "hero" | "banner";
}) {
  const [signedIn, setSignedIn] = React.useState(false);

  React.useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setSignedIn(true);
    });
  }, []);

  if (variant === "nav") {
    if (signedIn) {
      return (
        <Link href="/home">
          <Button variant="primary">
            Dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
      );
    }
    return (
      <div className="flex items-center gap-2">
        <Link href="/login">
          <Button variant="ghost">Sign in</Button>
        </Link>
        <Link href="/signup">
          <Button variant="primary">Get started</Button>
        </Link>
      </div>
    );
  }

  if (variant === "hero") {
    if (signedIn) {
      return (
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/home">
            <Button variant="primary">
              Go to Dashboard
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
          <Link href="/purchases/new">
            <Button variant="secondary">Add purchase</Button>
          </Link>
        </div>
      );
    }
    return (
      <div className="flex flex-wrap gap-3 pt-1">
        <Link href="/signup">
          <Button variant="primary">
            Get started free
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
        <Link href="/login">
          <Button variant="secondary">Sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <Link href={signedIn ? "/home" : "/signup"} className="shrink-0">
      <Button
        variant="secondary"
        className="bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface)]"
      >
        {signedIn ? "Go to Dashboard" : "Get started free"}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </Link>
  );
}

export function StickyHeader({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 w-full max-w-[100vw] border-b bg-[var(--bg)] transition-colors duration-200 ${
        scrolled ? "border-[var(--border)]" : "border-transparent"
      }`}
    >
      {children}
    </header>
  );
}

export function MobileLandingMenu({
  authSlot,
}: {
  authSlot?: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
      >
        {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 border-b border-[var(--border)] bg-[var(--bg)] px-4 py-4">
          <nav aria-label="Mobile landing navigation" className="flex flex-col gap-1">
            <a
              href="#features"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-[10px] px-3 text-body font-medium text-[var(--text)] hover:bg-[var(--surface)]"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-[10px] px-3 text-body font-medium text-[var(--text)] hover:bg-[var(--surface)]"
            >
              How it works
            </a>
            <a
              href="#faq"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-[10px] px-3 text-body font-medium text-[var(--text)] hover:bg-[var(--surface)]"
            >
              FAQ
            </a>
            {authSlot && (
              <div
                onClick={() => setOpen(false)}
                className="mt-2 flex flex-col gap-2 border-t border-[var(--border)] pt-3"
              >
                {authSlot}
              </div>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
