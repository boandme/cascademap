import { NextResponse } from "next/server";
import { writeLetter } from "@/lib/letter";
import { parsePedigree } from "@/lib/validate";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Request body must be JSON." }, { status: 400 });
  }
  const ped = parsePedigree(body?.pedigree);
  if (typeof ped === "string") return NextResponse.json({ ok: false, error: ped }, { status: 400 });
  const personId = typeof body.personId === "string" ? body.personId : "";
  const letter = writeLetter(ped, personId, {
    from: typeof body.from === "string" ? body.from.slice(0, 60) : undefined,
    variant: typeof body.variant === "string" ? body.variant.slice(0, 80) : undefined,
  });
  if (typeof letter === "string") return NextResponse.json({ ok: false, error: letter }, { status: 422 });
  return NextResponse.json({ ok: true, letter }, { headers: { "Cache-Control": "no-store" } });
}
