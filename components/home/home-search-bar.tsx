"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export function HomeSearchBar() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const inputId = React.useId();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/purchases?q=${encodeURIComponent(trimmed)}` : "/purchases");
  };

  return (
    <form onSubmit={handleSubmit} className="w-full" role="search">
      <label htmlFor={inputId} className="sr-only">
        Search purchases by product or seller
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search purchases, sellers, or invoices..."
          className="min-h-[48px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--surface)] pl-11 pr-4 py-2 text-body text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
        />
      </div>
    </form>
  );
}
