// Teste da lógica do e-gift card num Postgres em memória (PGlite). Não toca no banco real.
// Uso: NODE_PATH=<pasta com stub de server-only> npx tsx scripts/test-gift-cards.mts <caminho de @electric-sql/pglite/dist/index.js>
import assert from "node:assert/strict";

const pglitePath = process.argv[2];
const { PGlite } = await import(pglitePath);
const db = new PGlite();

type Stmt = { text: string; values: unknown[] } & PromiseLike<Record<string, unknown>[]>;
const tag = (strings: TemplateStringsArray, ...values: unknown[]): Stmt => {
  const text = strings.reduce((acc, part, i) => (i === 0 ? part : `${acc}$${i}${part}`), "");
  const run = () => db.query(text, values).then((r: { rows: Record<string, unknown>[] }) => r.rows);
  return { text, values, then: (a, b) => run().then(a, b) } as Stmt;
};
(globalThis as Record<string, unknown>).__ambAnalyticsSql = Object.assign(tag, {
  query: (text: string, values: unknown[] = []) => db.query(text, values).then((r: { rows: unknown[] }) => r.rows),
  transaction: async () => { throw new Error("not used"); },
});

const store = await import("../app/gift-cards/store.ts");

// Código: formato e normalização
assert.equal(store.normalizeGiftCardCode("amb abcd efgh jk23"), "AMB-ABCD-EFGH-JK23");
assert.equal(store.normalizeGiftCardCode("AMB-ABCD-EFGH-JK2O"), "", "letra O não existe no alfabeto");
assert.equal(store.normalizeGiftCardCode("short"), "");

// Emissão idempotente por sessão
const a = await store.issueGiftCard({ sessionId: "cs_test_1", amountUsd: 100, source: "purchase", purchaserEmail: "b@x.com", recipientEmail: "r@x.com" });
assert.ok(a.created && a.code && /^AMB-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(a.code));
const again = await store.issueGiftCard({ sessionId: "cs_test_1", amountUsd: 100, source: "purchase" });
assert.equal(again.created, false); assert.equal(again.cardId, a.cardId); assert.equal(again.code, undefined);
const code = a.code!;
assert.equal((await store.giftCardBalance(code))!.balanceUsd, 100);
assert.equal(await store.giftCardBalance("AMB-AAAA-BBBB-CCCC"), null);

// Reserva parcial: pedido de $60 usa $60
const h1 = await store.holdGiftCard(code, 60);
assert.equal(h1!.amountUsd, 60); assert.equal(h1!.balanceAfterUsd, 40); assert.equal(h1!.last4, code.slice(-4));
assert.equal((await store.giftCardBalance(code))!.balanceUsd, 40, "reserva some do saldo disponível");

// Segunda reserva maior que o saldo: só o que sobra
const h2 = await store.holdGiftCard(code, 75);
assert.equal(h2!.amountUsd, 40); assert.equal(h2!.balanceAfterUsd, 0);
assert.equal(await store.holdGiftCard(code, 10), null, "zerado não reserva");

// Checkout expirou: devolve; repetir não devolve duas vezes
assert.equal(await store.releaseGiftCardHold(h2!.holdId), true);
assert.equal(await store.releaseGiftCardHold(h2!.holdId), false);
assert.equal((await store.giftCardBalance(code))!.balanceUsd, 40);

// Pagamento concluído: captura; repetir não debita duas vezes
const c1 = await store.captureGiftCardHold(h1!.holdId);
assert.equal(c1.captured, true); assert.equal(c1.previous, "held");
const c1b = await store.captureGiftCardHold(h1!.holdId);
assert.equal(c1b.captured, false);
assert.equal((await store.giftCardBalance(code))!.balanceUsd, 40);

// Release depois de capture não devolve
assert.equal(await store.releaseGiftCardHold(h1!.holdId), false);
assert.equal((await store.giftCardBalance(code))!.balanceUsd, 40);

// Reserva vencida volta sozinha
const h3 = await store.holdGiftCard(code, 15, 1);
assert.equal((await store.giftCardBalance(code))!.balanceUsd, 25);
await db.query(`UPDATE amb_gift_card_redemptions SET hold_expires_at = now() - interval '1 minute' WHERE hold_id = $1`, [h3!.holdId]);
assert.equal((await store.giftCardBalance(code))!.balanceUsd, 40, "reserva vencida devolvida");

// Pagou depois que a reserva venceu (raro): debita mesmo assim
const late = await store.captureGiftCardHold(h3!.holdId);
assert.equal(late.captured, true); assert.equal(late.previous, "released");
assert.equal((await store.giftCardBalance(code))!.balanceUsd, 25);

// Pagamento em processamento: reserva estendida não vence
const h4 = await store.holdGiftCard(code, 5, 1);
await store.extendGiftCardHold(h4!.holdId);
await store.attachHoldToSession(h4!.holdId, "cs_test_2", "coupon_x");
assert.equal(await store.holdCoupon(h4!.holdId), "coupon_x");
assert.equal((await store.giftCardBalance(code))!.balanceUsd, 20);

const card = (await db.query(`SELECT initial_cents, spent_cents, held_cents FROM amb_gift_cards WHERE id = $1`, [a.cardId])).rows[0] as Record<string, number>;
assert.deepEqual([card.initial_cents, card.spent_cents, card.held_cents], [10000, 7500, 500]);
const stored = (await db.query(`SELECT code_hash, last4 FROM amb_gift_cards WHERE id = $1`, [a.cardId])).rows[0] as Record<string, string>;
assert.ok(!stored.code_hash.includes(code.replace(/-/g, "")), "código não fica gravado em texto");

console.log("gift card store: all assertions passed");
