import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function lookupViaGoogleCse(q: string): Promise<string | null> {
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

    const res = await fetch(endpoint.toString(), { next: { revalidate: 3600 } });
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

async function lookupViaDuckDuckGo(q: string): Promise<string | null> {
  try {
    const searchQuery = `${q} product`;
    const pageRes = await fetch(
      `https://duckduckgo.com/?q=${encodeURIComponent(searchQuery)}&iax=images&ia=images`,
      {
        headers: { "User-Agent": "Mozilla/5.0" },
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
        headers: { "User-Agent": "Mozilla/5.0" },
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

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) {
    return NextResponse.json({ imageUrl: null });
  }

  const imageUrl =
    (await lookupViaGoogleCse(q)) ?? (await lookupViaDuckDuckGo(q));

  return NextResponse.json({ imageUrl });
}
