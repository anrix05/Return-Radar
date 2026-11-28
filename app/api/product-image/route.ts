import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { lookupProductImage } from "@/lib/product-image";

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

  const imageUrl = await lookupProductImage(q);
  return NextResponse.json({ imageUrl });
}
