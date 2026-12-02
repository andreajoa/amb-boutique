import { NextRequest, NextResponse } from "next/server";
import { giftCardBalance, giftCardsConfigured, looksLikeGiftCardCode } from "../../../gift-cards/store";

export const runtime = "nodejs";

// Limite simples por IP para dificultar tentativa e erro de códigos (12 caracteres aleatórios ≈ 60 bits).
const attempts = new Map<string, { count: number; resetAt: number }>();
function limited(ip: string) {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt < now) { attempts.set(ip, { count: 1, resetAt: now + 10 * 60_000 }); return false; }
  entry.count += 1;
  return entry.count > 30;
}

export async function POST(request: NextRequest) {
  if (!giftCardsConfigured()) return NextResponse.json({ error: "Gift cards are temporarily unavailable." }, { status: 503 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  const body = await request.json().catch(() => null) as { code?: unknown } | null;
  if (!looksLikeGiftCardCode(body?.code)) return NextResponse.json({ error: "Enter a gift card code like AMB-XXXX-XXXX-XXXX." }, { status: 400 });
  try {
    const card = await giftCardBalance(body?.code);
    if (!card || card.status !== "active") return NextResponse.json({ error: "We couldn't find an active gift card with that code." }, { status: 404 });
    return NextResponse.json({ code: card.code, last4: card.last4, balanceUsd: card.balanceUsd, initialUsd: card.initialUsd });
  } catch (error) {
    console.error("AMB gift card balance failed", { error: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "Gift cards are temporarily unavailable." }, { status: 503 });
  }
}
