export async function lookupViaSerper(q: string): Promise<string | null> {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch("https://google.serper.dev/images", {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: `${q} product`, gl: "in", num: 3 }),
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      images?: Array<{ imageUrl?: string; thumbnailUrl?: string }>;
    };

    const first = (json.images ?? []).find(
      (img) =>
        (img.thumbnailUrl && img.thumbnailUrl.startsWith("https://")) ||
        (img.imageUrl && img.imageUrl.startsWith("https://"))
    );

    return first?.thumbnailUrl ?? first?.imageUrl ?? null;
  } catch {
    return null;
  }
}

export async function lookupViaGoogleCse(q: string): Promise<string | null> {
  const apiKey = process.env.GOOGLE_CSE_API_KEY;
  const cx = process.env.GOOGLE_CSE_CX;
  if (!apiKey || !cx) return null;

  try {
    const endpoint = new URL("https://www.googleapis.com/customsearch/v1");
    endpoint.searchParams.set("key", apiKey);
    endpoint.searchParams.set("cx", cx);
    endpoint.searchParams.set("searchType", "image");
    endpoint.searchParams.set("num", "3");
    endpoint.searchParams.set("safe", "active");
    endpoint.searchParams.set("imgSize", "medium");
    endpoint.searchParams.set("q", `${q} product`);

    const res = await fetch(endpoint.toString(), {
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      items?: Array<{ link?: string; image?: { thumbnailLink?: string } }>;
    };

    const firstValid = (json.items ?? []).find(
      (item) =>
        (item.image?.thumbnailLink && item.image.thumbnailLink.startsWith("https://")) ||
        (item.link && item.link.startsWith("https://"))
    );

    return firstValid?.image?.thumbnailLink ?? firstValid?.link ?? null;
  } catch {
    return null;
  }
}

export async function lookupViaBingImages(q: string): Promise<string | null> {
  try {
    const searchQuery = `${q} product`;
    const res = await fetch(
      `https://www.bing.com/images/search?q=${encodeURIComponent(searchQuery)}&form=HDRSC2`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          "Accept-Language": "en-IN,en;q=0.9",
        },
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 3600 },
      }
    );
    if (!res.ok) return null;

    const html = await res.text();
    const match = html.match(/https:\/\/tse\d+\.mm\.bing\.net\/th\/id\/[^"&]+/);
    if (!match?.[0]) return null;
    return match[0].replace(/&amp;/g, "&");
  } catch {
    return null;
  }
}

export async function lookupViaDuckDuckGo(q: string): Promise<string | null> {
  try {
    const searchQuery = `${q} product`;
    const pageRes = await fetch(
      `https://duckduckgo.com/?q=${encodeURIComponent(searchQuery)}&iax=images&ia=images`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        },
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 3600 },
      }
    );
    if (!pageRes.ok) return null;

    const html = await pageRes.text();
    const match = html.match(/vqd=([0-9-]+)/);
    if (!match?.[1]) return null;

    const imgRes = await fetch(
      `https://duckduckgo.com/i.js?l=in-en&o=json&q=${encodeURIComponent(searchQuery)}&vqd=${encodeURIComponent(match[1])}&f=,,,,,&p=1`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        },
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 3600 },
      }
    );
    if (!imgRes.ok) return null;

    const data = (await imgRes.json()) as {
      results?: Array<{ thumbnail?: string; image?: string }>;
    };

    const first = (data.results ?? []).find(
      (r) =>
        (r.thumbnail && r.thumbnail.startsWith("https://")) ||
        (r.image && r.image.startsWith("https://"))
    );

    return first?.thumbnail ?? first?.image ?? null;
  } catch {
    return null;
  }
}

export async function lookupProductImage(q: string): Promise<string | null> {
  const clean = q.trim().slice(0, 100);
  if (clean.length < 2) return null;

  // Use configured API directly so we never stall on blocked HTML scrapers
  if (process.env.SERPER_API_KEY) {
    return lookupViaSerper(clean);
  }
  if (process.env.GOOGLE_CSE_API_KEY && process.env.GOOGLE_CSE_CX) {
    const cse = await lookupViaGoogleCse(clean);
    if (cse) return cse;
  }

  return (await lookupViaBingImages(clean)) ?? (await lookupViaDuckDuckGo(clean));
}
