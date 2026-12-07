import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { products } from "../../data";
import { productForSize } from "../../product-pricing";
import { stockForSize } from "../../product-inventory";
import { getPreparationNotice } from "../../product-fulfillment";
import { getProductDeliveryWindows } from "../../product-delivery";
import { estimateOrderDelivery } from "../../fit-engine";
import { resolveShoeProductSlug } from "../../shoe-products";
import { generatedProducts } from "../../generated-products";
import { convertFromUsd, isMarketCode, markets } from "../../commerce";
import { calculateCartOfferPricing } from "../../checkout-pricing";
import { rankRecommendations } from "../../recommendations";
import { getStripe } from "../../stripe-server";
import { recordCheckoutJourney } from "../../email/commerce-lifecycle";
import { getAnalyticsSql } from "../../analytics/db";
import { attachHoldToSession, holdGiftCard, looksLikeGiftCardCode, releaseGiftCardHold, type GiftCardHold } from "../../gift-cards/store";
import { currentProductSlug } from "../../product-slug-aliases";

export const runtime = "nodejs";

type RequestedLine = { slug?: string; quantity?: number; size?: string; color?: string; heelHeightCm?: number; offer?: "cart-bump" | "post-purchase" };
type CheckoutBody = { items?: RequestedLine[]; market?: unknown; promotionCode?: string; giftCardCode?: string; orderNote?: string; visitorId?: string; parentSessionId?: string };

const stripeCountry = { US: "US", CA: "CA", UK: "GB", AU: "AU", NZ: "NZ" } as const;

export async function POST(request: NextRequest) {
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Secure checkout is prepared and will be activated when payment credentials are connected." }, { status: 503 });
  if (!generatedProducts.length) return NextResponse.json({ error: "The AMB preview catalogue cannot be purchased. Secure checkout will activate automatically after the real product CSV is imported." }, { status: 503 });

  const body = await request.json().catch(() => null) as CheckoutBody | null;
  if (!body?.items?.length || body.items.length > 20) return NextResponse.json({ error: "Your bag is empty or contains too many separate items." }, { status: 400 });

  let giftHold: GiftCardHold | null = null;
  let giftCouponId: string | null = null;
  try {
    const market = isMarketCode(body.market) ? body.market : "US";
    const normalized = body.items.map((line) => {
      const requestedHeel = line.heelHeightCm === undefined ? undefined : Number(line.heelHeightCm);
      const resolvedSlug = line.slug ? resolveShoeProductSlug(currentProductSlug(line.slug), requestedHeel) : undefined;
      const product = products.find((item) => item.slug === resolvedSlug);
      const quantity = line.quantity === undefined ? 1 : Number(line.quantity);
      if (!product) throw new Error("One of the selected products is no longer available.");
      if (product.shipsToUsOnly && market !== "US") throw new Error(`${product.name} ships only to addresses in the United States.`);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) throw new Error(`Choose a quantity between 1 and 10 for ${product.name}.`);
      if (product.stock !== undefined && product.stock <= 0) throw new Error(`${product.name} is currently unavailable.`);
      const size = typeof line.size === "string" ? line.size.trim() : "";
      const color = typeof line.color === "string" ? line.color.trim() : "";
      if (product.sizes?.length && !size) throw new Error(`Choose an available size for ${product.name}.`);
      const selectedColor = product.colorNames?.find((name) => name.toLowerCase() === color.toLowerCase());
      if (product.colorNames?.length && !selectedColor) throw new Error(`Choose an available color for ${product.name}.`);
      const selectedLine = { ...line, size, color: selectedColor || color };

      if (product.heelHeightCm !== undefined && requestedHeel !== undefined && requestedHeel !== product.heelHeightCm) {
        throw new Error(`Choose an available heel height for ${product.name}.`);
      }
      const shoeVariant = product.shoeVariants?.length
        ? product.shoeVariants.find((variant) => variant.heelHeightCm === requestedHeel)
        : undefined;
      if (product.shoeVariants?.length && !shoeVariant) throw new Error(`Choose an available heel height for ${product.name}.`);
      if (shoeVariant && !shoeVariant.sizes.includes(size)) throw new Error(`Size ${size} is not available with the selected heel height for ${product.name}.`);
      if (!shoeVariant && product.sizes?.length && !product.sizes.includes(size)) throw new Error(`Size ${size} is not available for ${product.name}.`);
      const selectedHeelHeightCm = shoeVariant?.heelHeightCm ?? product.heelHeightCm;
      const availableStock = stockForSize({ slug: product.slug, stock: shoeVariant?.stock ?? product.stock }, size);
      if (availableStock !== undefined && availableStock <= 0) throw new Error(`${product.name} is currently unavailable.`);
      return { line: selectedLine, product: productForSize(product, size), quantity, selectedHeelHeightCm, preparationNotice: getPreparationNotice(product), availableStock };
    });
    // A product can occur on multiple cart lines (sizes, offers, or old carts).
    // Check their combined quantity before creating a payment session.
    const quantitiesByProduct = new Map<string, number>();
    const quantitiesBySelection = new Map<string, number>();
    for (const item of normalized) {
      const quantity = (quantitiesByProduct.get(item.product.slug) || 0) + item.quantity;
      quantitiesByProduct.set(item.product.slug, quantity);
      if (item.product.stock !== undefined && quantity > item.product.stock) {
        throw new Error(`Only ${item.product.stock} of ${item.product.name} are currently available.`);
      }
      const selection = JSON.stringify([item.product.slug, item.line.size, item.selectedHeelHeightCm]);
      const sizeQuantity = (quantitiesBySelection.get(selection) || 0) + item.quantity;
      quantitiesBySelection.set(selection, sizeQuantity);
      if (item.availableStock !== undefined && sizeQuantity > item.availableStock) {
        throw new Error(`Only ${item.availableStock} of ${item.product.name} in size ${item.line.size} are currently available.`);
      }
    }
    const preparationNotices = [...new Set(normalized.flatMap((item) => item.preparationNotice ? [item.preparationNotice] : []))];
    const hasPreparation = preparationNotices.length > 0;
    // Same per-piece calculation as the product page and the bag, so every place shows the same dates.
    const supplierWindows = await Promise.all(normalized.map((item) => getProductDeliveryWindows(item.product.slug).catch(() => undefined)));
    const orderDelivery = estimateOrderDelivery(market, normalized.map((item, index) => ({
      preparationNotice: item.preparationNotice,
      supplierWindow: supplierWindows[index]?.[market],
    })));
    const pricing = calculateCartOfferPricing(
      normalized.map((item) => ({
        product: item.product,
        quantity: item.quantity,
        offer: item.line.offer,
      })),
      market,
      body.promotionCode,
    );
    const { subtotalUsd, packedWeightOz, globalOffer, shippingQuotes } = pricing;
    if (market !== "US" && packedWeightOz > 64) throw new Error("This international parcel needs a live carrier quote. Please contact AMB BOUTIQUE for delivery assistance.");

    const cartBumps = normalized.filter((item) => item.line.offer === "cart-bump");
    if (cartBumps.length) {
      const standardItems = normalized.filter((item) => !item.line.offer);
      const anchors = standardItems.map((item) => item.product);
      const allowedBumps = rankRecommendations(products, anchors.map((product) => product.slug), [], anchors);
      if (cartBumps.length > 1 || !anchors.length || !allowedBumps.some((product) => product.slug === cartBumps[0].product.slug)) {
        throw new Error("That cart offer is not available for this selection.");
      }
    }

    const isPostPurchase = normalized.some((item) => item.line.offer === "post-purchase");
    let parentSession: Stripe.Checkout.Session | null = null;
    if (isPostPurchase) {
      if (!body.parentSessionId || normalized.length !== 1) throw new Error("This private offer is no longer available.");
      parentSession = await stripe.checkout.sessions.retrieve(body.parentSessionId);
      const isRecent = parentSession.created * 1000 > Date.now() - 24 * 60 * 60 * 1000;
      const isOriginalPaidOrder = parentSession.payment_status === "paid"
        && parentSession.metadata?.store === "AMB BOUTIQUE"
        && parentSession.metadata?.order_type !== "post-purchase"
        && parentSession.metadata?.market === market;
      if (!isRecent || !isOriginalPaidOrder) throw new Error("This private offer is no longer available.");

      const purchasedSlugs = (parentSession.metadata?.purchased_slugs || "").split("|").filter(Boolean);
      const anchors = purchasedSlugs.map((slug) => products.find((product) => product.slug === slug)).filter((product): product is (typeof products)[number] => Boolean(product));
      if (!anchors.length) throw new Error("This private offer is no longer available.");
      const allowed = rankRecommendations(products, purchasedSlugs, [], anchors).some((product) => product.slug === normalized[0].product.slug);
      if (!allowed) throw new Error("That item is not an eligible match for this order.");
    }

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = normalized.map((item, index) => {
      const linePricing = pricing.lines[index];
      const margin = linePricing.margin;
      const heelDescription = item.selectedHeelHeightCm ? `Heel ${item.selectedHeelHeightCm} cm` : "";
      return {
        quantity: item.quantity,
        price_data: {
          currency: markets[market].currency.toLowerCase(),
          unit_amount: linePricing.unitAmountMinor,
          product_data: {
            name: item.product.name,
            description: [
              `Size ${item.line.size || "Selected"}`,
              `Color ${item.line.color || "Selected"}`,
              heelDescription,
              item.preparationNotice,
              margin.approvedPercent ? `${margin.approvedPercent}% best eligible AMB offer` : "",
            ].filter(Boolean).join(" · "),
            metadata: {
              slug: item.product.slug,
              size: item.line.size || "",
              color: item.line.color || "",
              heel_height_cm: item.selectedHeelHeightCm ? String(item.selectedHeelHeightCm) : "",
              offer: item.line.offer || "standard",
              margin_guard: margin.costKnown ? "verified" : "catalog-cost-pending",
              ...(item.preparationNotice ? { preparation_notice: item.preparationNotice } : {}),
            },
          },
        },
      };
    });

    const shippingOptions: Stripe.Checkout.SessionCreateParams.ShippingOption[] = shippingQuotes.map((quote) => ({
      shipping_rate_data: {
        type: "fixed_amount",
        fixed_amount: { amount: Math.round(convertFromUsd(quote.amountUsd, market) * 100), currency: markets[market].currency.toLowerCase() },
        display_name: orderDelivery ? `${quote.label} · Estimated arrival ${orderDelivery.rangeLabel}` : quote.label,
        ...(!orderDelivery && !hasPreparation ? { delivery_estimate: { minimum: { unit: "business_day" as const, value: quote.minBusinessDays }, maximum: { unit: "business_day" as const, value: quote.maxBusinessDays } } } : {}),
        metadata: { quote_id: quote.id, source: quote.source },
      },
    }));

    const origin = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;
    const purchasedSlugs = normalized.map((item) => item.product.slug).join("|").slice(0, 450);
    const orderType = isPostPurchase ? "post-purchase" : "standard";
    const customer = typeof parentSession?.customer === "string" ? parentSession.customer : undefined;
    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: "payment",
      ui_mode: "embedded_page",
      branding_settings: { display_name: "AMB Boutique" },
      payment_intent_data: {
        description: "AMB Boutique — Order",
        statement_descriptor_suffix: "AMB BOUTIQUE",
      },
      line_items: lineItems,
      shipping_options: shippingOptions,
      // 17/11/2026: "auto" — a Stripe pede o endereço de cobrança só quando o banco exige (era obrigatório e repetia o de entrega).
      billing_address_collection: "auto",
      shipping_address_collection: { allowed_countries: [stripeCountry[market]] },
      ...(customer ? { customer } : { customer_creation: "always" as const }),
      phone_number_collection: { enabled: true },
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === "true" },
      redirect_on_completion: "always",
      return_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
      // 17/11/2026: link nativo de recuperação (recria o carrinho por 30 dias) para a sequência de abandono.
      after_expiration: { recovery: { enabled: true } },
      custom_text: {
        shipping_address: { message: orderDelivery
          ? `Estimated arrival for this order: ${orderDelivery.rangeLabel}.${hasPreparation ? " Includes the extra preparation time shown on made-to-order pieces." : ""}`
          : hasPreparation
            ? "This order includes items with additional preparation time before dispatch. Check each item's preparation notice. Delivery time is additional."
            : "Delivery estimates and duties vary by destination. Review the shipping details before completing your order." },
        submit: { message: "Your payment is encrypted and processed securely by Stripe." },
      },
      metadata: {
        store: "AMB BOUTIQUE",
        fulfillment_status: "unfulfilled",
        order_type: orderType,
        parent_session_id: parentSession?.id || "",
        purchased_slugs: purchasedSlugs,
        market,
        currency: markets[market].currency,
        offer_source: globalOffer.source,
        requested_discount_percent: String(globalOffer.percent),
        visitor_id: (body.visitorId || "").slice(0, 100),
        order_note: (body.orderNote || "").slice(0, 450),
        ...(hasPreparation ? { preparation_notice: preparationNotices.join(" ").slice(0, 500) } : {}),
        ...(orderDelivery ? { delivery_min_date: orderDelivery.minDateIso, delivery_max_date: orderDelivery.maxDateIso } : {}),
      },
    };
    // 17/11/2026: quem já deu o e-mail (pop-up, newsletter ou "salvar sacola") chega com ele preenchido no checkout.
    // Um campo a menos, e se desistir a recuperação tem para onde mandar (48 de 50 abandonos não tinham e-mail).
    if (!customer && body.visitorId) {
      const visitorSql = getAnalyticsSql();
      const known = visitorSql ? await visitorSql`
        SELECT email FROM amb_analytics_visitors
        WHERE visitor_id = ${body.visitorId.slice(0, 100)} AND email IS NOT NULL LIMIT 1
      `.catch(() => []) as Array<{ email: string | null }> : [];
      const knownEmail = known[0]?.email?.trim().toLowerCase();
      if (knownEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(knownEmail)) sessionParams.customer_email = knownEmail;
    }
    // 01/12/2026: AMB e-gift card. Reserva o saldo antes de abrir o pagamento e aplica como desconto em valor
    // (cupom único da sessão). Vale só para as peças; o frete continua no cartão. Sobra de saldo fica no gift card.
    const giftCardCode = typeof body.giftCardCode === "string" ? body.giftCardCode.trim() : "";
    if (giftCardCode) {
      if (!looksLikeGiftCardCode(giftCardCode)) throw new Error("That gift card code doesn't look right. It should be like AMB-XXXX-XXXX-XXXX.");
      const rate = markets[market].rate;
      const itemsMinor = lineItems.reduce((sum, line) => sum + (line.price_data?.unit_amount || 0) * (line.quantity || 1), 0);
      const toUsd = (minor: number) => Math.floor(minor / rate) / 100;
      giftHold = await holdGiftCard(giftCardCode, toUsd(itemsMinor));
      if (!giftHold) throw new Error("This gift card has no remaining balance or the code is not valid.");
      const fullCover = giftHold.amountUsd >= toUsd(itemsMinor);
      let amountOff = fullCover ? itemsMinor : Math.min(itemsMinor, Math.round(giftHold.amountUsd * rate * 100));
      // A Stripe não cobra menos de 50 centavos: ou a peça sai de graça, ou sobram pelo menos 50 centavos para o cartão.
      if (!fullCover && itemsMinor - amountOff < 50) {
        await releaseGiftCardHold(giftHold.holdId);
        giftHold = itemsMinor > 50 ? await holdGiftCard(giftCardCode, toUsd(itemsMinor - 50)) : null;
        if (!giftHold) throw new Error("This gift card can't be applied to this order. Please contact us.");
        amountOff = Math.min(itemsMinor - 50, Math.round(giftHold.amountUsd * rate * 100));
      }
      const coupon = await stripe.coupons.create({
        amount_off: amountOff,
        currency: markets[market].currency.toLowerCase(),
        duration: "once",
        max_redemptions: 1,
        redeem_by: Math.floor(Date.now() / 1000) + 2 * 60 * 60,
        name: `Gift card ending ${giftHold.last4}`,
        metadata: { store: "AMB BOUTIQUE", kind: "gift-card", hold_id: giftHold.holdId },
      });
      giftCouponId = coupon.id;
      sessionParams.discounts = [{ coupon: coupon.id }];
      sessionParams.metadata = {
        ...sessionParams.metadata,
        gift_card_hold: giftHold.holdId,
        gift_card_last4: giftHold.last4,
        gift_card_applied_usd: giftHold.amountUsd.toFixed(2),
      };
    }
    const session = await stripe.checkout.sessions.create(sessionParams);
    if (!session.client_secret) throw new Error("Secure checkout could not be initialized.");
    if (giftHold) await attachHoldToSession(giftHold.holdId, session.id, giftCouponId).catch((error) => console.error("AMB gift card hold link failed", { sessionId: session.id, error: error instanceof Error ? error.message : "unknown" }));
    await recordCheckoutJourney({
      sessionId: session.id,
      visitorId: body.visitorId,
      market,
      currency: markets[market].currency,
      amountTotal: convertFromUsd(subtotalUsd, market),
      cart: normalized.map((item, index) => {
        const unitAmountMinor = lineItems[index]?.price_data?.unit_amount;
        return {
          slug: item.product.slug,
          name: item.product.name,
          image: item.product.images?.[0] || null,
          quantity: item.quantity,
          size: item.line.size || "Selected",
          color: item.line.color || "Selected",
          heelHeightCm: item.selectedHeelHeightCm,
          offer: item.line.offer || "standard",
          priceUsd: item.product.price,
          unitAmount: typeof unitAmountMinor === "number" ? unitAmountMinor / 100 : undefined,
          currency: markets[market].currency,
          ...(item.preparationNotice ? { preparationNotice: item.preparationNotice } : {}),
        };
      }),
      metadata: { orderType, requestedDiscountPercent: globalOffer.percent, ...(orderDelivery ? { deliveryMinDate: orderDelivery.minDateIso, deliveryMaxDate: orderDelivery.maxDateIso } : {}), ...(giftHold ? { giftCardAppliedUsd: giftHold.amountUsd, giftCardLast4: giftHold.last4 } : {}) },
    }).catch((error) => console.error("AMB checkout journey persistence failed", {
      sessionId: session.id,
      error: error instanceof Error ? error.message : "unknown",
    }));
    return NextResponse.json({ clientSecret: session.client_secret, sessionId: session.id });
  } catch (error) {
    if (giftHold) await releaseGiftCardHold(giftHold.holdId).catch(() => undefined);
    if (giftCouponId) await stripe.coupons.del(giftCouponId).catch(() => undefined);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Checkout could not be started." }, { status: 400 });
  }
}
