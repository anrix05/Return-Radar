import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ReturnRadarLogo } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Page Not Found | ReturnRadar",
  description: "The requested ReturnRadar page could not be found.",
};

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-5 px-4 text-center">
      <Link href="/" className="rounded-[10px]">
        <ReturnRadarLogo variant="mark" size={32} />
      </Link>
      <div className="flex flex-col gap-2">
        <span className="text-overline text-[var(--urgent)]">404</span>
        <h1 className="text-heading text-[var(--text)]">Page not found</h1>
        <p className="text-body text-[var(--text-muted)]">
          The page you are looking for does not exist or has been moved.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/home">
          <Button variant="primary">Go to Dashboard</Button>
        </Link>
        <Link href="/">
          <Button variant="secondary">Back to Home</Button>
        </Link>
      </div>
    </main>
  );
}
