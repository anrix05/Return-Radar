"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Package, Plus, PlusCircle, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { ReturnRadarLogo } from "@/components/ui/logo";

const NAV_ITEMS = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/purchases", label: "Purchases", icon: Package },
  { href: "/purchases/new", label: "Add", icon: PlusCircle },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function useActiveRoute() {
  const pathname = usePathname();
  return React.useCallback(
    (href: string) => {
      if (href === "/purchases") {
        return (
          pathname === "/purchases" ||
          (pathname.startsWith("/purchases/") && pathname !== "/purchases/new")
        );
      }
      return pathname === href || pathname.startsWith(`${href}/`);
    },
    [pathname]
  );
}

function SidebarNav() {
  const isActive = useActiveRoute();
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-[44px] items-center gap-3 rounded-[10px] px-3 py-2 text-body font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]",
              active
                ? "bg-[var(--primary)] text-[var(--on-primary)]"
                : "text-[var(--text-muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
            )}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{item.label === "Add" ? "Add purchase" : item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function MobileTabNav() {
  const isActive = useActiveRoute();
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-[var(--border)] bg-[var(--surface)] px-2 py-1 pb-[max(4px,env(safe-area-inset-bottom))] md:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[10px] px-1 py-1 text-caption font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]",
              active
                ? "font-semibold text-[var(--text)]"
                : "text-[var(--text-muted)]"
            )}
          >
            <Icon
              className={cn(
                "h-5 w-5",
                active ? "text-[var(--primary)]" : "text-[var(--text-muted)]"
              )}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] md:flex">
      {/* Desktop & Tablet Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:w-52 lg:w-60 md:shrink-0 md:flex-col md:border-r md:border-[var(--border)] md:bg-[var(--surface)] md:p-4"
      >
        <Link
          href="/"
          className="mb-6 flex min-h-[44px] items-center rounded-[10px] px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
        >
          <ReturnRadarLogo variant="mark" size={28} />
        </Link>

        <React.Suspense fallback={null}>
          <SidebarNav />
        </React.Suspense>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 md:hidden">
          <Link
            href="/"
            className="flex min-h-[44px] items-center rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          >
            <ReturnRadarLogo variant="mark" size={26} />
          </Link>
          <Link
            href="/purchases/new"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[var(--primary)] px-3 py-1.5 text-caption font-semibold text-[var(--on-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add
          </Link>
        </header>

        <main className="animate-fade-up mx-auto w-full min-w-0 max-w-[1280px] flex-1 px-4 py-6 pb-24 md:px-6 lg:px-8 md:py-8 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <React.Suspense fallback={null}>
        <MobileTabNav />
      </React.Suspense>
    </div>
  );
}
