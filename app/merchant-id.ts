import { createHash } from "node:crypto";

/** O Merchant recusa id/item_group_id com mais de 50 caracteres (133 peças caíam por isso).
 * Ids até 50 ficam iguais (não perdem a aprovação); os longos viram prefixo + hash estável e único.
 * Usado pelo feed dos EUA e pelo JSON-LD da página (productGroupID igual ao item_group_id). */
export function merchantId(raw: string) {
  if (raw.length <= 50) return raw;
  return `${raw.slice(0, 41).replace(/-+$/, "")}-${createHash("sha1").update(raw).digest("hex").slice(0, 8)}`;
}
