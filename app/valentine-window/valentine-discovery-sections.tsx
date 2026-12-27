"use client";
/* eslint-disable @next/next/no-img-element */

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import type { MarketCode } from "../commerce";
import { FIRST_ORDER_DISCOUNT_PERCENT } from "../commerce";
import { localizedPath } from "../market-path";
import { useStore } from "../store-provider";
import type {
  ValentineCloseUpItem,
  ValentineIndexRow,
  ValentineWallItem,
} from "./valentine-curations";

const WALL_CATEGORIES: Array<"All" | ValentineWallItem["categoryGroup"]> = [
  "All",
  "Dresses",
  "Bags",
  "Heels",
  "Knits & Tops",
  "Skirts & Sets",
  "Jewelry",
];

/* ============================================================================
 * SECTION D — KINETIC MULTI-COLUMN CATALOG WALL ("One Valentine Edit")
 * ========================================================================== */
export function ValentineKineticWall({
  items,
  totalEligibleCount,
  market,
}: {
  items: ValentineWallItem[];
  totalEligibleCount: number;
  market: MarketCode;
}) {
  const { addItem, formatMoney, trackEvent } = useStore();
  const [activeGroup, setActiveGroup] = useState<"All" | ValentineWallItem["categoryGroup"]>("All");
  const [colCount, setColCount] = useState(5);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const wallRef = useRef<HTMLDivElement>(null);
  const colRefs = useRef<Array<HTMLDivElement | null>>([]);

  const filtered = useMemo(
    () =>
      activeGroup === "All"
        ? items
        : items.filter((item) => item.categoryGroup === activeGroup),
    [items, activeGroup],
  );

  const columns = useMemo(() => {
    const count = Math.max(2, Math.min(colCount, filtered.length || 2));
    const cols: ValentineWallItem[][] = Array.from({ length: count }, () => []);
    filtered.forEach((item, idx) => {
      cols[idx % count].push(item);
    });
    return cols;
  }, [filtered, colCount]);

  useEffect(() => {
    const syncCols = () => {
      const w = window.innerWidth;
      setColCount(w >= 1220 ? 5 : w >= 860 ? 4 : w >= 560 ? 3 : 2);
    };
    syncCols();
    window.addEventListener("resize", syncCols);
    return () => window.removeEventListener("resize", syncCols);
  }, []);

  // Opposite-direction scroll motion on alternating columns (GPU translate3d, paused off-screen)
  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let visible = true;

    const frame = () => {
      raf = 0;
      if (!visible) return;
      const r = wall.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < -180 || r.top > vh + 180) return;
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      colRefs.current.forEach((col, i) => {
        if (!col) return;
        const maxTravel = Math.max(0, col.offsetHeight - r.height);
        const travel = Math.min(maxTravel, r.height * (0.28 + (i % 3) * 0.1));
        const y = i % 2 === 1 ? -travel * (1 - p) : -travel * p;
        col.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      });
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) onScroll();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(wall);
    frame();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [columns.length, activeGroup]);

  const handleQuickAdd = useCallback(
    (item: ValentineWallItem) => {
      addItem(item.product, {
        size: item.defaultSize,
        color: item.colorLabel,
        quantity: 1,
      });
      trackEvent("add_to_cart", {
        slug: item.slug,
        category: item.product.category,
        source: "valentine-kinetic-wall",
        valueUsd: item.price,
      });
      setToast(`Added ${item.name} (${item.defaultSize}) to bag`);
      window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), 2400);
    },
    [addItem, trackEvent],
  );

  return (
    <section className="vw-wall-sec" id="valentine-wall" aria-label="Full Valentine Edit Wall">
      <div className="vw-wrap vw-wall-head">
        <div>
          <p className="vw-eyebrow vw-gold">The Valentine Archive · {totalEligibleCount}+ curated pieces</p>
          <h2>
            One edit.
            <br />
            <i>{totalEligibleCount}+ pieces.</i>
          </h2>
        </div>
        <div className="vw-wall-side">
          <p>
            From long-sleeve winter blazer dresses and ribbed knits to structured handbags, pointed
            heels and gold links — scroll the wall or tap <b>+</b> to add directly to your bag.
          </p>
          <Link className="vw-btn vw-btn-glow" href={localizedPath("/valentine", market)}>
            Open Full Valentine Edit
          </Link>
        </div>
      </div>

      {/* Interactive Category Filter Chips */}
      <div className="vw-wrap vw-wall-filters" role="group" aria-label="Filter catalog wall by category">
        {WALL_CATEGORIES.map((group) => {
          const isOn = activeGroup === group;
          const count =
            group === "All"
              ? items.length
              : items.filter((i) => i.categoryGroup === group).length;
          return (
            <button
              key={group}
              type="button"
              className={isOn ? "is-on" : ""}
              aria-pressed={isOn}
              onClick={() => setActiveGroup(group)}
            >
              <span>{group}</span>
              <small>{count}</small>
            </button>
          );
        })}
      </div>

      <div className="vw-wall-frame" ref={wallRef}>
        <div className="vw-wall-cols">
          {columns.map((colItems, colIdx) => (
            <div
              key={`${activeGroup}-col-${colIdx}`}
              className="vw-wall-col"
              ref={(el) => {
                colRefs.current[colIdx] = el;
              }}
            >
              {colItems.map((item) => (
                <article
                  key={item.slug}
                  className="vw-wall-tile"
                  data-group={item.categoryGroup}
                  style={{ "--wt": item.tint } as CSSProperties}
                >
                  <Link href={item.href} className="vw-wall-link" aria-label={`${item.name}, ${formatMoney(item.price)}`}>
                    <div className="vw-wall-media">
                      <img
                        className={`img-front${item.hoverImage ? " has-back" : ""}`}
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                      />
                      {item.hoverImage && (
                        <img
                          className="img-back"
                          src={item.hoverImage}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                    </div>
                    <div className="vw-wall-caption">
                      <span className="vw-wall-cat">{item.categoryGroup}</span>
                      <b>{item.name}</b>
                      <em suppressHydrationWarning>{formatMoney(item.price)}</em>
                    </div>
                  </Link>
                  <button
                    type="button"
                    className="vw-wall-quick"
                    aria-label={`Quick add ${item.name} size ${item.defaultSize}`}
                    onClick={() => handleQuickAdd(item)}
                  >
                    +
                  </button>
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className={`vw-toast${toast ? " is-shown" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </section>
  );
}

/* ============================================================================
 * SECTION E — THE VALENTINE INDEX (Silk Wipe + 5-Photo Fan Reveal)
 * ========================================================================== */
export function ValentineEditorialIndex({ rows }: { rows: ValentineIndexRow[] }) {
  return (
    <section className="vw-index-sec" id="valentine-index" aria-label="Shop Valentine Catalogue by Category">
      <div className="vw-wrap vw-index-head">
        <div>
          <p className="vw-eyebrow vw-berry">Direct navigation · Every category in stock</p>
          <h2>
            The Valentine <i>Index</i>
          </h2>
        </div>
        <p className="vw-index-note">
          Hover any chapter to preview five curated silhouettes, or click to explore the full
          collection.
        </p>
      </div>

      <nav className="vw-index-list" aria-label="Valentine categories with live item counts">
        {rows.map((row) => (
          <Link
            key={row.no}
            href={row.href}
            className={`vw-index-row ink-${row.wipeInk}`}
            style={{ "--idx-wipe": row.wipeColor } as CSSProperties}
          >
            <span className="vw-index-no">{row.no}</span>

            <span className="vw-index-main">
              <strong>{row.name}</strong>
              <small>{row.subtitle}</small>
            </span>

            <span className="vw-index-meta">
              <span className="vw-index-fan" aria-hidden="true">
                {row.previews.map((thumb, idx) => (
                  <span
                    key={thumb.slug}
                    className="vw-index-thumb"
                    style={{ "--fan-k": idx } as CSSProperties}
                  >
                    <img src={thumb.src} alt="" loading="lazy" decoding="async" />
                  </span>
                ))}
              </span>
              <span className="vw-index-count">{row.count} pieces</span>
              <svg className="vw-index-arrow" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </span>
          </Link>
        ))}
      </nav>
    </section>
  );
}

/* ============================================================================
 * SECTION F — UP CLOSE: CRAFT, FABRIC & HANDBAG INTERIORS (Draggable Strip)
 * ========================================================================== */
export function ValentineUpCloseStrip({ items }: { items: ValentineCloseUpItem[] }) {
  const { formatMoney } = useStore();
  const trackWrapRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const drag = useRef({ active: false, startX: 0, startLeft: 0, moved: false });

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = trackWrapRef.current;
    if (!el) return;
    drag.current = { active: true, startX: e.clientX, startLeft: el.scrollLeft, moved: false };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current.active) return;
    const el = trackWrapRef.current;
    if (!el) return;
    const dx = e.clientX - drag.current.startX;
    if (Math.abs(dx) > 5) {
      drag.current.moved = true;
      setIsDragging(true);
      el.scrollLeft = drag.current.startLeft - dx;
    }
  };

  const endDrag = () => {
    drag.current.active = false;
    window.setTimeout(() => {
      setIsDragging(false);
      drag.current.moved = false;
    }, 40);
  };

  const scrollStep = (dir: -1 | 1) => {
    const el = trackWrapRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(320, el.clientWidth * 0.72), behavior: "smooth" });
  };

  return (
    <section className="vw-close-sec" id="valentine-up-close" aria-label="Up Close Craft and Handbag Interiors">
      <div className="vw-wrap vw-close-head">
        <div>
          <p className="vw-eyebrow vw-berry">Craft, Texture &amp; Handbag Interiors</p>
          <h2>
            Up <i>close</i>
          </h2>
        </div>
        <div className="vw-close-head-right">
          <p>
            Three-compartment lined interiors, Chantilly lace hems, sculpted buckles and gold-tone
            hardware — inspect the finishing touches before your order arrives.
          </p>
          <div className="vw-arrows">
            <button
              type="button"
              aria-label="Scroll detail strip left"
              onClick={() => scrollStep(-1)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3 5 8l5 5" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Scroll detail strip right"
              onClick={() => scrollStep(1)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="m6 3 5 5-5 5" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div
        ref={trackWrapRef}
        className={`vw-close-rail${isDragging ? " is-dragging" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
      >
        <div className="vw-close-track">
          {items.map((item) => (
            <Link
              key={item.slug}
              href={item.href}
              className="vw-close-tile"
              draggable={false}
              onClick={(e) => {
                if (drag.current.moved) e.preventDefault();
              }}
            >
              <div className="vw-close-img">
                <span className="vw-close-kind">{item.detailKind}</span>
                <img src={item.src} alt={`${item.name} — ${item.caption}`} loading="lazy" decoding="async" draggable={false} />
              </div>
              <div className="vw-close-cap">
                <div>
                  <b>{item.caption}</b>
                  <span>
                    {item.name} · <em suppressHydrationWarning>{formatMoney(item.price)}</em>
                  </span>
                </div>
                <small>{item.no}</small>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * SECTION G — SCROLL-DRIVEN CRIMSON VELVET CURTAIN & WAX-SEAL FINALE
 * (HIGZ zipper-footer inspired luxury ribbon-parting reveal)
 * ========================================================================== */
export function ValentineVelvetCurtainFinale({
  market,
  newsletterSlot,
}: {
  market: MarketCode;
  newsletterSlot: ReactNode;
}) {
  const outerRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      queueMicrotask(() => setProgress(1));
      return;
    }

    let raf = 0;
    const sync = () => {
      raf = 0;
      const el = outerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const travel = Math.max(220, r.height - vh);
      const p = Math.min(1, Math.max(0, (-r.top + vh * 0.24) / (travel + vh * 0.24)));
      setProgress(p);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };

    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Smooth S-curve opening for the velvet curtain panels + gold ribbon seam
  const easedOpen = progress * progress * (3 - 2 * progress);
  const wordmarkReveal = Math.min(1, Math.max(0, (progress - 0.32) / 0.68));
  const curtainDone = easedOpen > 0.92;

  return (
    <section
      className="vw-curtain-finale"
      ref={outerRef}
      aria-label="AMB Boutique Valentine Private List and Finale"
      style={
        {
          "--vw-open": easedOpen.toFixed(4),
          "--vw-reveal": wordmarkReveal.toFixed(4),
        } as CSSProperties
      }
    >
      <div className="vw-curtain-sticky">
        {/* Revealed Luxury Interior: Newsletter + CTAs + Draped VALENTINE Wordmark */}
        <div className="vw-curtain-interior">
          <div className="vw-wrap vw-curtain-inner">
            <div className="vw-curtain-top-grid">
              <div className="vw-curtain-copy">
                <p className="vw-eyebrow vw-gold">AMB Boutique · February 14 Finale</p>
                <h2>
                  Dressed to be
                  <br />
                  <i>remembered.</i>
                </h2>
                <p className="vw-curtain-sub">
                  Join the private AMB list for early access to new romantic edits and{" "}
                  <b>{FIRST_ORDER_DISCOUNT_PERCENT}% off</b> your first full-price order.
                </p>
                <div className="vw-ctas">
                  <Link className="vw-btn vw-btn-glow" href={localizedPath("/valentine", market)}>
                    Shop the Valentine Edit
                  </Link>
                  <Link className="vw-btn vw-btn-line" href="/gift-cards">
                    Send an E-Gift Card
                  </Link>
                </div>
              </div>

              <div className="vw-curtain-newsletter">
                <p className="vw-eyebrow vw-gold">Private Access · Welcome Offer</p>
                <h3>Spring &amp; Valentine drops first</h3>
                <div className="vw-curtain-form">{newsletterSlot}</div>
              </div>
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
        </div>

        {/* Scroll-Driven Crimson Velvet Drapery Overlay + Sliding Gold Ribbon & Wax Seal Clasp */}
        <div
          className={`vw-velvet-overlay${curtainDone ? " is-open" : ""}`}
          aria-hidden="true"
        >
          <div className="vw-velvet-panel is-left">
            <span className="vw-velvet-edge" />
            <span className="vw-velvet-monogram">AMB</span>
          </div>
          <div className="vw-velvet-panel is-right">
            <span className="vw-velvet-edge" />
            <span className="vw-velvet-monogram">FEB 14</span>
          </div>
          <div className="vw-velvet-seam">
            <span className="vw-velvet-ribbon" />
            <div className="vw-velvet-clasp">
              <img src="/valentine/prop-wax-seal.webp" alt="" />
              <span>Scroll to unseal</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
