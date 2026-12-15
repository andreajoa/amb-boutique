// Datas do layout de Valentine's Day nos Estados Unidos (14 de fevereiro).
// Sem dependências externas: funciona igual no servidor (Next.js ISR) e no navegador.
import { HOLIDAY_WINDOW_END } from "../holiday/window";

/**
 * CHAVE DE PROGRAMAÇÃO AUTOMÁTICA (aprovada pelo André em 14/12/2026):
 * - Até 01/01/2027 23:59 NY (02/01 05:00 UTC): roda normalmente o layout de Fim de Ano (`holidayWindowActive`).
 * - De 02/01/2027 00:00 NY até 14/02/2027 23:59 NY (15/02 05:00 UTC): entra automaticamente o layout de Valentine's Day
 *   (home, mega menu, coleções, páginas de produto, sacola, descontos Spend & Save, cupom, e-gift cards e checkout Stripe).
 * - Em 15/02/2027 00:00 NY (15/02 05:00 UTC): volta sozinho o layout normal da AMB Boutique, sem precisar de novo deploy.
 */
export const VALENTINE_AUTO_SCHEDULE_ENABLED = true;

// Início logo na saída do layout de Fim de Ano: 00:00 de 02/01/2027 em Nova York (05:00 UTC).
export const VALENTINE_WINDOW_START = HOLIDAY_WINDOW_END;

// Fim à 00:00 de 15/02/2027 em Nova York (05:00 UTC), logo após o fim do Valentine's Day (14/02) nos EUA.
export const VALENTINE_WINDOW_END = Date.UTC(2027, 1, 15, 5);

// Último instante para pedidos padrão dos EUA (12–18 dias úteis + 1 dia útil de preparo, descontando MLK Day 18/01)
// chegarem até 13/02/2027 (véspera do Valentine's Day): fim de 19/01/2027 em Nova York (20/01 05:00 UTC).
export const VALENTINE_US_ORDER_CUTOFF_END = Date.UTC(2027, 0, 20, 5);

export function valentineDeliveryOpen(now = Date.now()): boolean {
  return now < VALENTINE_US_ORDER_CUTOFF_END;
}

export function valentineScheduleInWindow(now = Date.now()): boolean {
  return now >= VALENTINE_WINDOW_START && now < VALENTINE_WINDOW_END;
}

/**
 * Retorna `true` somente quando a programação automática estiver habilitada E a data atual estiver
 * entre 02/01/2027 e 14/02/2027 (horário de Nova York). Enquanto `VALENTINE_AUTO_SCHEDULE_ENABLED`
 * for `false`, a loja principal permanece 100% inalterada e a versão pode ser vista em `/valentine-preview`.
 */
export function valentineWindowActive(now = Date.now()): boolean {
  if (!VALENTINE_AUTO_SCHEDULE_ENABLED) return false;
  return valentineScheduleInWindow(now);
}
