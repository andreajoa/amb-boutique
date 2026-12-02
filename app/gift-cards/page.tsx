import type { Metadata } from "next";
import { Footer, Header } from "../components";
import { getStripePublishableKey } from "../stripe-server";
import { GiftCardShop } from "./gift-card-shop";
import { GIFT_CARD_AMOUNTS_USD, GIFT_CARD_MAX_USD, GIFT_CARD_MIN_USD } from "./limits";
import "./gift-cards.css";

export const metadata: Metadata = {
  title: "E-Gift Cards",
  description: "Give an AMB BOUTIQUE e-gift card from $25 to $500. Delivered by email in minutes, never expires, no fees.",
  alternates: { canonical: "/gift-cards" },
};

export default function GiftCardsPage() {
  return <main className="gc-page">
    <Header />
    <GiftCardShop publishableKey={getStripePublishableKey()} amounts={[...GIFT_CARD_AMOUNTS_USD]} min={GIFT_CARD_MIN_USD} max={GIFT_CARD_MAX_USD} />
    <Footer />
  </main>;
}
