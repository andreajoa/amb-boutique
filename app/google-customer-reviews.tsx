"use client";

import { useEffect } from "react";

// Google Customer Reviews: depois da compra o Google oferece à cliente uma pesquisa por e-mail na data
// de entrega. As notas viram a "store rating" (estrelas) da AMB no Google Search e no Shopping.
// Só liga quando NEXT_PUBLIC_GOOGLE_MERCHANT_ID existir (programa ativado no Merchant Center).
// ID da conta AMB BOUTIQUE no Merchant Center (público: vai no script do Google). A env sobrescreve.
const merchantId = Number(process.env.NEXT_PUBLIC_GOOGLE_MERCHANT_ID || 530262922);

export type ReviewOptIn = { orderId: string; email: string; country: string; deliveryDate: string };

type SurveyApi = { load: (name: string, callback: () => void) => void; surveyoptin: { render: (options: Record<string, unknown>) => void } };

export function GoogleCustomerReviews({ optIn }: { optIn: ReviewOptIn }) {
  useEffect(() => {
    if (!merchantId) return;
    const render = () => {
      const gapi = (window as unknown as { gapi?: SurveyApi }).gapi;
      gapi?.load("surveyoptin", () => gapi.surveyoptin.render({
        merchant_id: merchantId,
        order_id: optIn.orderId,
        email: optIn.email,
        delivery_country: optIn.country,
        estimated_delivery_date: optIn.deliveryDate,
        opt_in_style: "BOTTOM_RIGHT_DIALOG",
      }));
    };
    if ((window as unknown as { gapi?: SurveyApi }).gapi) { render(); return; }
    const script = document.createElement("script");
    script.src = "https://apis.google.com/js/platform.js";
    script.async = true;
    script.onload = render;
    document.body.appendChild(script);
  }, [optIn]);
  return null;
}
