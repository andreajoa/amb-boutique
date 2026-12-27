"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ProductCard, type ProductCardProduct } from "../components";
import { useStore } from "../store-provider";

/* Contagem regressiva até o prazo de pedido dos EUA para entrega antes de 14 de fevereiro (19 de janeiro). */
export function ValentineCountdown({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (now === null) return null;

  if (now >= endsAt) {
    return (
      <section className="vw-countdown is-giftcard" aria-label="Valentine's Day instant gifting">
        <div className="vw-wrap">
          <p>
            Standard February 14 shipping cut-off has passed — send an{" "}
            <b>AMB Valentine E-Gift Card</b> by email in minutes.
          </p>
          <Link className="vw-u-link" href="/gift-cards">
            Send instant e-gift card
          </Link>
        </div>
      </section>
    );
  }

  const total = Math.floor((endsAt - now) / 1000);
  const parts = [
    ["Days", Math.floor(total / 86400)],
    ["Hrs", Math.floor((total % 86400) / 3600)],
    ["Min", Math.floor((total % 3600) / 60)],
    ["Sec", total % 60],
  ] as const;

  return (
    <section className="vw-countdown" aria-label="Valentine's Day U.S. delivery cut-off">
      <div className="vw-wrap">
        <p>
          Order by <b>January 19</b> for U.S. delivery before <b>Valentine&apos;s Day (Feb 14)</b>
        </p>
        <div className="vw-timer" role="timer">
          {parts.map(([label, value]) => (
            <span key={label}>
              <b>{String(value).padStart(2, "0")}</b>
              <small>{label}</small>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ValentinePromoRail({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const sync = () =>
      setEdges({
        start: rail.scrollLeft < 4,
        end: rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 4,
      });
    sync();
    rail.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      rail.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  const step = (direction: 1 | -1) => {
    const rail = railRef.current;
    const card = rail?.querySelector<HTMLElement>(".vw-promo");
    rail?.scrollBy({
      left: direction * (card ? card.getBoundingClientRect().width + 20 : rail.clientWidth),
      behavior: "smooth",
    });
  };

  return (
    <section className="vw-section vw-tight" id="valentine-offers">
      <div className="vw-wrap">
        <div className="vw-rail-head">
          <div>
            <p className="vw-eyebrow vw-berry">{eyebrow}</p>
            <h2>{title}</h2>
          </div>
          <div className="vw-arrows">
            <button
              type="button"
              aria-label="Previous Valentine offers"
              disabled={edges.start}
              onClick={() => step(-1)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3 5 8l5 5" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Next Valentine offers"
              disabled={edges.end}
              onClick={() => step(1)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="m6 3 5 5-5 5" />
              </svg>
            </button>
          </div>
        </div>
        <div className="vw-rail" ref={railRef} tabIndex={0} aria-label="Valentine offers">
          {children}
        </div>
      </div>
    </section>
  );
}

export function ValentineCopyCode({ code }: { code: string }) {
  const [status, setStatus] = useState("New customers only. Single best offer applies automatically.");
  const { setPromoCode } = useStore();
  return (
    <>
      <div className="vw-code-row">
        <code>{code}</code>
        <button
          type="button"
          onClick={async () => {
            setPromoCode(code);
            try {
              await navigator.clipboard.writeText(code);
              setStatus("Copied & applied to your bag.");
            } catch {
              setStatus("Applied to your bag.");
            }
          }}
        >
          Apply code
        </button>
      </div>
      <p className="vw-code-status" aria-live="polite">
        {status}
      </p>
    </>
  );
}

export type ValentineGiftCardItem = ProductCardProduct & {
  category?: string;
};

export function ValentineGiftGuide({ products }: { products: ValentineGiftCardItem[] }) {
  const filters = [
    ["all", "All Prices"],
    ["50", "Under $50"],
    ["100", "Under $100"],
    ["100plus", "$100 & Up"],
  ] as const;
  const catFilters = [
    ["all", "All Types"],
    ["Dresses", "Dresses"],
    ["Bags", "Bags"],
    ["Shoes", "Heels"],
    ["Accessories", "Jewelry"],
  ] as const;

  const [filter, setFilter] = useState<(typeof filters)[number][0]>("all");
  const [catFilter, setCatFilter] = useState<(typeof catFilters)[number][0]>("all");
  const [limit, setLimit] = useState(12);

  const matching = useMemo(
    () =>
      products.filter((product) => {
        const price = product.price;
        const priceOk =
          filter === "all" ||
          (filter === "50" && price < 50) ||
          (filter === "100" && price < 100) ||
          (filter === "100plus" && price >= 100);
        const catOk = catFilter === "all" || product.category === catFilter;
        return priceOk && catOk;
      }),
    [products, filter, catFilter],
  );

  const shown = useMemo(() => matching.slice(0, limit), [matching, limit]);

  const moreHref =
    filter === "50"
      ? "/valentine/gifts-under-50"
      : filter === "100"
        ? "/valentine/gifts-under-100"
        : "/valentine/gifts-for-her";

  return (
    <section className="vw-section vw-tight" id="valentine-gifts">
      <div className="vw-wrap">
        <div className="vw-head">
          <div>
            <p className="vw-eyebrow vw-berry">The February 14 Gift Guide · {matching.length} ready to ship</p>
            <h2>Gifts by price &amp; style</h2>
          </div>
          <div className="vw-gift-controls">
            <div className="vw-filters" role="group" aria-label="Filter Valentine gifts by price">
              {filters.map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={filter === value}
                  onClick={() => {
                    setFilter(value);
                    setLimit(12);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="vw-cat-pills" role="group" aria-label="Filter Valentine gifts by type">
              {catFilters.map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={catFilter === value}
                  onClick={() => {
                    setCatFilter(value);
                    setLimit(12);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="vw-grid">
          {shown.map((product) => (
            <ProductCard key={product.slug} product={product} compact />
          ))}
        </div>
        <div className="vw-more">
          {matching.length > shown.length && (
            <button
              type="button"
              className="vw-btn vw-btn-outline-dark"
              onClick={() => setLimit((n) => n + 12)}
            >
              Show More Gifts ({matching.length - shown.length} left)
            </button>
          )}
          <Link className="vw-u-link" href={moreHref}>
            View full Valentine gift edit
          </Link>
          <Link className="vw-u-link" href="/gift-cards">
            Or send an instant e-gift card
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * Efeito #5 do vídeo: Palavra gigante `VALENTINE` revelando cobertura de cetim carmesim e pétalas de rosa
 * pixel a pixel de cima para baixo conforme a rolagem chega ao fecho da página.
 */
export function ValentineDrapedWordmarkFinale() {
  const secRef = useRef<HTMLElement>(null);
  const [reveal, setReveal] = useState(1);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const sync = () => {
      const el = secRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const start = window.innerHeight * 0.92;
      const end = window.innerHeight * 0.34;
      const t = Math.min(1, Math.max(0, (start - r.top) / Math.max(120, start - end)));
      setReveal(t);
    };
    const onScroll = () => {
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", sync);
    };
  }, []);

  return (
    <section
      className="vw-finale-band"
      ref={secRef}
      aria-label="AMB Boutique Valentine's Day Finale"
      style={{ "--vw-reveal": reveal.toFixed(4) } as CSSProperties}
    >
      <div className="vw-wrap vw-finale-inner">
        <p className="vw-eyebrow vw-gold">AMB Boutique · February 14</p>
        <h2>Dressed to be remembered</h2>
        <div className="vw-ctas vw-center-ctas">
          <Link className="vw-btn vw-btn-glow" href="/valentine">
            Shop the Valentine Edit
          </Link>
          <Link className="vw-btn vw-btn-line" href="/gift-cards">
            Send an E-Gift Card
          </Link>
        </div>

        <div className="vw-wordmark-stage" aria-hidden="true">
          <Image
            className="vw-wordmark-base"
            src="/valentine/wordmark-clean.webp"
            alt=""
            width={1800}
            height={440}
          />
          <Image
            className="vw-wordmark-draped"
            src="/valentine/wordmark-draped.webp"
            alt=""
            width={1800}
            height={440}
          />
        </div>
      </div>
    </section>
  );
}

export function ValentineMoney({ usd }: { usd: number }) {
  const { formatMoney } = useStore();
  return <span suppressHydrationWarning>{formatMoney(usd)}</span>;
}
