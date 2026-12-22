import { NextResponse } from "next/server";
import { infer } from "@/lib/infer";
import { parsePedigree } from "@/lib/validate";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Request body must be JSON." }, { status: 400 });
  }
  const ped = parsePedigree(body);
  if (typeof ped === "string") return NextResponse.json({ ok: false, error: ped }, { status: 400 });
  const result = infer(ped);
  return NextResponse.json(result, { status: result.ok ? 200 : 422, headers: { "Cache-Control": "no-store" } });
}
