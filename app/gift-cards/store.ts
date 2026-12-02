import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { getAnalyticsSql } from "../analytics/db";

// AMB e-gift cards (01/12/2026). Saldo sempre em USD. O código nunca é gravado: só o hash SHA-256 e os 4 últimos.
// Reserva → captura: o checkout reserva o valor antes de criar a sessão da Stripe; o webhook captura quando o
// pagamento conclui e devolve o valor quando a sessão expira ou falha. Reservas vencidas voltam sozinhas.

export { GIFT_CARD_AMOUNTS_USD, GIFT_CARD_MAX_USD, GIFT_CARD_MIN_USD } from "./limits";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O e 1/I

export function normalizeGiftCardCode(raw: unknown) {
  if (typeof raw !== "string") return "";
  const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = compact.startsWith("AMB") ? compact.slice(3) : compact;
  if (body.length !== 12) return "";
  if ([...body].some((char) => !ALPHABET.includes(char))) return "";
  return `AMB-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
}

export function looksLikeGiftCardCode(raw: unknown) {
  return Boolean(normalizeGiftCardCode(raw));
}

function hashCode(code: string) {
  return createHash("sha256").update(`amb-gift-card:${code}`).digest("hex");
}

function generateCode() {
  const bytes = randomBytes(12);
  let body = "";
  for (const byte of bytes) body += ALPHABET[byte % ALPHABET.length];
  return `AMB-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
}

const cents = (usd: number) => Math.round(usd * 100);

let schemaReady: Promise<void> | null = null;

export function giftCardsConfigured() {
  return Boolean(getAnalyticsSql());
}

async function ensureSchema() {
  const sql = getAnalyticsSql();
  if (!sql) throw new Error("Gift cards are temporarily unavailable.");
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS amb_gift_cards (
        id BIGSERIAL PRIMARY KEY,
        code_hash TEXT NOT NULL UNIQUE,
        last4 TEXT NOT NULL,
        initial_cents INTEGER NOT NULL CHECK (initial_cents > 0),
        spent_cents INTEGER NOT NULL DEFAULT 0,
        held_cents INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        source TEXT NOT NULL DEFAULT 'purchase',
        stripe_session_id TEXT UNIQUE,
        purchaser_email TEXT,
        purchaser_name TEXT,
        recipient_email TEXT,
        recipient_name TEXT,
        message TEXT,
        delivered_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS amb_gift_card_redemptions (
        hold_id TEXT PRIMARY KEY,
        card_id BIGINT NOT NULL REFERENCES amb_gift_cards(id),
        stripe_session_id TEXT,
        amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
        status TEXT NOT NULL DEFAULT 'held',
        coupon_id TEXT,
        hold_expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS amb_gift_card_redemptions_held ON amb_gift_card_redemptions (hold_expires_at) WHERE status = 'held'`;
      await sql`CREATE INDEX IF NOT EXISTS amb_gift_card_redemptions_session ON amb_gift_card_redemptions (stripe_session_id)`;
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
  return sql;
}

/** Devolve ao saldo as reservas de checkouts que nunca concluíram (sessão da Stripe dura 1 h). */
async function releaseStaleHolds() {
  const sql = await ensureSchema();
  await sql`
    WITH released AS (
      UPDATE amb_gift_card_redemptions SET status = 'released', updated_at = now()
      WHERE status = 'held' AND hold_expires_at < now()
      RETURNING card_id, amount_cents
    ), totals AS (
      SELECT card_id, SUM(amount_cents)::int AS amount FROM released GROUP BY card_id
    )
    UPDATE amb_gift_cards g SET held_cents = GREATEST(0, g.held_cents - totals.amount), updated_at = now()
    FROM totals WHERE g.id = totals.card_id
  `;
}

export type GiftCardBalance = { code: string; last4: string; balanceUsd: number; initialUsd: number; status: string };

export async function giftCardBalance(rawCode: unknown): Promise<GiftCardBalance | null> {
  const code = normalizeGiftCardCode(rawCode);
  if (!code) return null;
  await releaseStaleHolds();
  const sql = await ensureSchema();
  const rows = await sql`
    SELECT last4, initial_cents, spent_cents, held_cents, status FROM amb_gift_cards WHERE code_hash = ${hashCode(code)} LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;
  const balance = Math.max(0, Number(row.initial_cents) - Number(row.spent_cents) - Number(row.held_cents));
  return { code, last4: String(row.last4), balanceUsd: balance / 100, initialUsd: Number(row.initial_cents) / 100, status: String(row.status) };
}

export type GiftCardIssueInput = {
  sessionId: string | null;
  amountUsd: number;
  source: "purchase" | "store-credit";
  purchaserEmail?: string | null;
  purchaserName?: string | null;
  recipientEmail?: string | null;
  recipientName?: string | null;
  message?: string | null;
};

/**
 * Cria o cartão. Idempotente por sessão da Stripe: o webhook e a página de sucesso podem chamar juntos.
 * O código em texto só existe na primeira chamada (para o e-mail); depois só o hash fica no banco.
 */
export async function issueGiftCard(input: GiftCardIssueInput): Promise<{ created: boolean; code?: string; last4: string; cardId: number }> {
  const sql = await ensureSchema();
  if (input.sessionId) {
    const existing = await sql`SELECT id, last4 FROM amb_gift_cards WHERE stripe_session_id = ${input.sessionId} LIMIT 1`;
    if (existing[0]) return { created: false, last4: String(existing[0].last4), cardId: Number(existing[0].id) };
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const rows = await sql`
      INSERT INTO amb_gift_cards (code_hash, last4, initial_cents, source, stripe_session_id, purchaser_email, purchaser_name, recipient_email, recipient_name, message)
      VALUES (${hashCode(code)}, ${code.slice(-4)}, ${cents(input.amountUsd)}, ${input.source}, ${input.sessionId}, ${input.purchaserEmail || null}, ${input.purchaserName || null}, ${input.recipientEmail || null}, ${input.recipientName || null}, ${input.message || null})
      ON CONFLICT DO NOTHING
      RETURNING id
    `;
    if (rows[0]) return { created: true, code, last4: code.slice(-4), cardId: Number(rows[0].id) };
    if (input.sessionId) {
      const existing = await sql`SELECT id, last4 FROM amb_gift_cards WHERE stripe_session_id = ${input.sessionId} LIMIT 1`;
      if (existing[0]) return { created: false, last4: String(existing[0].last4), cardId: Number(existing[0].id) };
    }
  }
  throw new Error("Could not issue the gift card.");
}

export async function markGiftCardDelivered(cardId: number) {
  const sql = await ensureSchema();
  await sql`UPDATE amb_gift_cards SET delivered_at = now(), updated_at = now() WHERE id = ${cardId}`;
}

export type GiftCardHold = { holdId: string; cardId: number; amountUsd: number; last4: string; balanceAfterUsd: number };

/**
 * Reserva até `maxUsd` do saldo, de forma atômica (o UPDATE reavalia o saldo na linha travada).
 * Devolve null se o código não existe ou está zerado.
 */
export async function holdGiftCard(rawCode: unknown, maxUsd: number, holdMinutes = 180): Promise<GiftCardHold | null> {
  const code = normalizeGiftCardCode(rawCode);
  if (!code || !(maxUsd > 0)) return null;
  await releaseStaleHolds();
  const sql = await ensureSchema();
  const holdId = randomUUID();
  const maxCents = Math.floor(maxUsd * 100);
  const rows = await sql`
    WITH s AS (
      SELECT id, last4, initial_cents - spent_cents - held_cents AS available
      FROM amb_gift_cards WHERE code_hash = ${hashCode(code)} AND status = 'active'
      FOR UPDATE
    ), pick AS (
      SELECT id, last4, available, LEAST(${maxCents}::int, available) AS amount FROM s WHERE available > 0
    ), upd AS (
      UPDATE amb_gift_cards g SET held_cents = g.held_cents + pick.amount, updated_at = now()
      FROM pick WHERE g.id = pick.id
      RETURNING g.id
    )
    INSERT INTO amb_gift_card_redemptions (hold_id, card_id, amount_cents, hold_expires_at)
    SELECT ${holdId}, pick.id, pick.amount, now() + make_interval(mins => ${holdMinutes}::int)
    FROM pick JOIN upd ON upd.id = pick.id
    RETURNING card_id, amount_cents,
      (SELECT last4 FROM pick) AS last4,
      (SELECT available - amount FROM pick) AS balance_after
  `;
  const row = rows[0];
  if (!row) return null;
  return { holdId, cardId: Number(row.card_id), amountUsd: Number(row.amount_cents) / 100, last4: String(row.last4), balanceAfterUsd: Number(row.balance_after) / 100 };
}

export async function attachHoldToSession(holdId: string, sessionId: string, couponId: string | null) {
  const sql = await ensureSchema();
  await sql`UPDATE amb_gift_card_redemptions SET stripe_session_id = ${sessionId}, coupon_id = ${couponId}, updated_at = now() WHERE hold_id = ${holdId}`;
}

/** Pagamento concluído: a reserva vira gasto. Idempotente. Se a reserva já tinha sido devolvida, debita mesmo assim. */
export async function captureGiftCardHold(holdId: string) {
  const sql = await ensureSchema();
  const rows = await sql`
    WITH prev AS (
      SELECT hold_id, card_id, amount_cents, status FROM amb_gift_card_redemptions
      WHERE hold_id = ${holdId} AND status IN ('held', 'released')
      FOR UPDATE
    ), r AS (
      UPDATE amb_gift_card_redemptions x SET status = 'captured', updated_at = now()
      FROM prev WHERE x.hold_id = prev.hold_id
      RETURNING x.card_id
    )
    UPDATE amb_gift_cards g SET
      spent_cents = g.spent_cents + prev.amount_cents,
      held_cents = CASE WHEN prev.status = 'held' THEN GREATEST(0, g.held_cents - prev.amount_cents) ELSE g.held_cents END,
      updated_at = now()
    FROM prev JOIN r ON r.card_id = prev.card_id
    WHERE g.id = prev.card_id
    RETURNING g.id, prev.amount_cents, prev.status AS previous
  `;
  return rows[0] ? { captured: true, amountUsd: Number(rows[0].amount_cents) / 100, previous: String(rows[0].previous) } : { captured: false };
}

/** Checkout expirou ou falhou: devolve o valor reservado. Idempotente. */
export async function releaseGiftCardHold(holdId: string) {
  const sql = await ensureSchema();
  const rows = await sql`
    WITH r AS (
      UPDATE amb_gift_card_redemptions SET status = 'released', updated_at = now()
      WHERE hold_id = ${holdId} AND status = 'held'
      RETURNING card_id, amount_cents
    )
    UPDATE amb_gift_cards g SET held_cents = GREATEST(0, g.held_cents - r.amount_cents), updated_at = now()
    FROM r WHERE g.id = r.card_id
    RETURNING g.id
  `;
  return Boolean(rows[0]);
}

export async function holdCoupon(holdId: string) {
  const sql = await ensureSchema();
  const rows = await sql`SELECT coupon_id FROM amb_gift_card_redemptions WHERE hold_id = ${holdId} LIMIT 1`;
  return (rows[0]?.coupon_id as string | null) || null;
}

/** Pagamento aceito mas ainda processando (ex.: débito bancário): mantém a reserva por até 14 dias. */
export async function extendGiftCardHold(holdId: string) {
  const sql = await ensureSchema();
  await sql`UPDATE amb_gift_card_redemptions SET hold_expires_at = now() + interval '14 days', updated_at = now() WHERE hold_id = ${holdId} AND status = 'held'`;
}
