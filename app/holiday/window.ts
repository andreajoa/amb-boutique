// Datas do layout de fim de ano. Sem dependências: usado no servidor e no navegador.
// 01/12/2026 (André): o layout atual fica em stand-by (código intacto) e VOLTA a ficar ativo no dia 02/01/2027.
// Virada à 00:00 de 02/01/2027 em Nova York (05:00 UTC), sem novo deploy.
export const HOLIDAY_WINDOW_END = Date.UTC(2027, 0, 2, 5);
// Último dia para pedidos dos EUA chegarem até 31/12 (12–18 dias úteis + 1 de preparo).
export const NEW_YEAR_ORDER_CUTOFF_END = Date.UTC(2026, 11, 4, 5);

/** Layout de fim de ano (home, mega menu com fotos) ligado até 01/01/2027; em 02/01 volta o layout atual. */
export function holidayWindowActive(now = Date.now()) {
  return now < HOLIDAY_WINDOW_END;
}
