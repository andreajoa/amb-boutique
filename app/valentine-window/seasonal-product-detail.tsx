"use client";

import type { ReactNode } from "react";
import type { Product } from "../data";
import type { ProductDeliveryWindows } from "../product-delivery-shared";
import ProductDetail from "../products/[slug]/product-detail";
import HolidayProductDetail from "../holiday-window/holiday-product";
import { useHolidayWindow } from "../holiday-window/holiday-menu";
import ValentineProductDetail from "./valentine-product";
import { useValentineWindow } from "./valentine-context";

/**
 * Alternador sazonal da página de produto (PDP):
 * - De 02/01/2027 00:00 NY a 14/02/2027 23:59 NY (ou durante a revisão de prévia Valentine): `ValentineProductDetail`
 * - Até 01/01/2027 23:59 NY: `HolidayProductDetail`
 * - A partir de 15/02/2027 00:00 NY: `ProductDetail` padrão da AMB Boutique
 * Todo JSON-LD Schema.org e o bloco SEO/GEO `answers` continuam 100% renderizados no servidor.
 */
export function SeasonalProductDetail(props: {
  product: Product;
  initialSize?: string;
  initialHeelHeightCm?: number;
  initialDeliveryWindows?: ProductDeliveryWindows;
  answers?: ReactNode;
}) {
  const valentineWindow = useValentineWindow();
  const holidayWindow = useHolidayWindow() && !valentineWindow;

  if (valentineWindow) return <ValentineProductDetail {...props} />;
  if (holidayWindow) return <HolidayProductDetail {...props} />;
  return <ProductDetail {...props} />;
}
