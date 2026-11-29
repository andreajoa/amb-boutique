"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getDirectProductImage,
  getProductImageStyle,
  type ProductCardProduct,
} from "./components";
import { hasPriceRange, productPrice } from "./product-pricing";
import { useStore } from "./store-provider";

const AUTO_ADVANCE_MS = 3500;
const SWIPE_THRESHOLD_PX = 42;

type SlideEntry = {
  key: string;
  product: ProductCardProduct;
  copy: number;
  indexInCatalog: number;
};

export function NewInCarousel({ products }: { products: ProductCardProduct[] }) {
  const { formatMoney } = useStore();
  const count = products.length;
  const canLoop = count > 4;

  const [slideState, setSlideState] = useState(() => ({
    index: canLoop ? count : 0,
    animated: false,
  }));
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isPageHidden, setIsPageHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const rafPairRef = useRef<number>(0);
  const draggedRef = useRef(false);

  const activeIndex = canLoop
    ? Math.min(Math.max(slideState.index, 0), count * 3 - 1)
    : Math.min(Math.max(slideState.index, 0), Math.max(0, count - 1));

  const logicalIndex = count > 0
    ? (((activeIndex - (canLoop ? count : 0)) % count) + count) % count
    : 0;

  const slides: SlideEntry[] = useMemo(() => {
    if (!canLoop) {
      return products.map((product, indexInCatalog) => ({
        key: `single-${product.slug}`,
        product,
        copy: 1,
        indexInCatalog,
      }));
    }
    return [0, 1, 2].flatMap((copy) =>
      products.map((product, indexInCatalog) => ({
        key: `copy-${copy}-${product.slug}`,
        product,
        copy,
        indexInCatalog,
      })),
    );
  }, [canLoop, products]);

  const step = useCallback(
    (delta: 1 | -1) => {
      if (count <= 1) return;
      if (!canLoop) {
        setSlideState((prev) => ({
          index: (prev.index + delta + count) % count,
          animated: !reducedMotion,
        }));
        return;
      }

      setSlideState((prev) => {
        const nearOuterEdge = prev.index >= count * 3 - 5 || prev.index <= 4;
        if (nearOuterEdge) {
          const normalized = count + (((prev.index - count) % count + count) % count);
          window.cancelAnimationFrame(rafPairRef.current);
          rafPairRef.current = window.requestAnimationFrame(() => {
            rafPairRef.current = window.requestAnimationFrame(() => {
              setSlideState({
                index: normalized + delta,
                animated: !reducedMotion,
              });
            });
          });
          return { index: normalized, animated: false };
        }
        return { index: prev.index + delta, animated: !reducedMotion };
      });
    },
    [canLoop, count, reducedMotion],
  );

  const handleTransitionEnd = useCallback(
    (event: React.TransitionEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget || !canLoop) return;
      setSlideState((prev) => {
        if (prev.index >= count * 2 || prev.index < count) {
          const normalized = count + (((prev.index - count) % count + count) % count);
          return { index: normalized, animated: false };
        }
        return prev;
      });
    },
    [canLoop, count],
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(media.matches);
    syncMotion();
    media.addEventListener("change", syncMotion);

    const syncVisibility = () => setIsPageHidden(document.hidden);
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);

    const section = sectionRef.current;
    let observer: IntersectionObserver | null = null;
    if (section && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => setIsInView(entry.isIntersecting));
        },
        { threshold: 0.12 },
      );
      observer.observe(section);
    }

    return () => {
      window.cancelAnimationFrame(rafPairRef.current);
      media.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (
      !canLoop ||
      reducedMotion ||
      isHovered ||
      isFocused ||
      isDragging ||
      !isInView ||
      isPageHidden
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      step(1);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [canLoop, isDragging, isFocused, isHovered, isInView, isPageHidden, reducedMotion, step]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || count <= 1) return;

    let pointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let deltaX = 0;
    let lockedHorizontal = false;

    const clearDragOffset = () => {
      track.style.removeProperty("--carousel-drag-x");
      track.classList.remove("is-dragging");
      setIsDragging(false);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      deltaX = 0;
      lockedHorizontal = false;
      draggedRef.current = false;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      if (!lockedHorizontal) {
        if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
          pointerId = null;
          clearDragOffset();
          return;
        }
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
          lockedHorizontal = true;
          draggedRef.current = true;
          setIsDragging(true);
          track.classList.add("is-dragging");
          if (event.pointerType !== "touch") {
            try {
              track.setPointerCapture(event.pointerId);
            } catch {}
          }
        }
      }

      if (!lockedHorizontal) return;
      deltaX = dx;
      track.style.setProperty("--carousel-drag-x", `${dx.toFixed(1)}px`);
    };

    const finishPointer = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const finalDelta = deltaX;
      const wasHorizontal = lockedHorizontal;
      pointerId = null;
      lockedHorizontal = false;
      deltaX = 0;
      if (track.hasPointerCapture?.(event.pointerId)) {
        try {
          track.releasePointerCapture(event.pointerId);
        } catch {}
      }
      clearDragOffset();
      if (wasHorizontal) {
        if (finalDelta <= -SWIPE_THRESHOLD_PX) step(1);
        else if (finalDelta >= SWIPE_THRESHOLD_PX) step(-1);
      }
    };

    const onClickCapture = (event: MouseEvent) => {
      if (!draggedRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      draggedRef.current = false;
    };

    track.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", finishPointer, { passive: true });
    window.addEventListener("pointercancel", finishPointer, { passive: true });
    track.addEventListener("click", onClickCapture, true);

    return () => {
      track.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishPointer);
      window.removeEventListener("pointercancel", finishPointer);
      track.removeEventListener("click", onClickCapture, true);
      clearDragOffset();
    };
  }, [count, step]);

  if (count === 0) return null;

  const trackStyle = {
    "--carousel-index": activeIndex,
  } as CSSProperties;

  return (
    <section
      ref={sectionRef}
      className="new-in-runway"
      aria-labelledby="home-new-in"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsFocused(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          step(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          step(1);
        }
      }}
    >
      <div className="new-in-runway-head shell">
        <div className="new-in-runway-title">
          <p>JUST IN</p>
          <h2 id="home-new-in">New In</h2>
        </div>
        <div className="new-in-runway-links">
          <span className="new-in-runway-counter" aria-hidden="true">
            {String(logicalIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <Link href="/collections/new-in" data-track="new-in-carousel:view-all">
            View all new arrivals
          </Link>
        </div>
      </div>

      <div className="new-in-runway-stage">
        {count > 1 && (
          <button
            type="button"
            className="new-in-runway-arrow is-prev"
            onClick={() => step(-1)}
            aria-label="Previous new arrival"
            data-track="new-in-carousel:prev"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14.5 6.5 9 12l5.5 5.5" />
            </svg>
          </button>
        )}

        <div className="new-in-runway-viewport">
          <div
            ref={trackRef}
            className={`new-in-runway-track${slideState.animated && !isDragging ? " is-animated" : ""}`}
            style={trackStyle}
            onTransitionEnd={handleTransitionEnd}
          >
            {slides.map(({ key, product, copy, indexInCatalog }) => {
              const isClone = canLoop && copy !== 1;
              const directImage = getDirectProductImage(product, 0);
              const eagerLoad =
                (copy === 1 && indexInCatalog < 5) ||
                (copy === 0 && indexInCatalog >= count - 4) ||
                (copy === 2 && indexInCatalog < 4);

              return (
                <article
                  key={key}
                  className="new-in-card"
                  aria-hidden={isClone ? "true" : undefined}
                  data-product-slug={isClone ? undefined : product.slug}
                >
                  <Link
                    href={`/products/${product.slug}`}
                    tabIndex={isClone ? -1 : undefined}
                    className={`new-in-card-media${directImage ? " has-direct-image" : ""}`}
                    style={directImage ? undefined : getProductImageStyle(product, 0)}
                    aria-label={isClone ? undefined : `View ${product.name}`}
                    data-track={`view-product:${product.slug}`}
                    draggable={false}
                  >
                    {directImage && (
                      <Image
                        className="new-in-card-img"
                        src={directImage}
                        alt={isClone ? "" : product.name}
                        fill
                        loading={eagerLoad ? "eager" : "lazy"}
                        sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
                        draggable={false}
                      />
                    )}
                  </Link>
                  <div className="new-in-card-caption">
                    <Link
                      href={`/products/${product.slug}`}
                      tabIndex={isClone ? -1 : undefined}
                      className="new-in-card-name"
                      data-track={`view-product:${product.slug}`}
                      draggable={false}
                    >
                      {product.name}
                    </Link>
                    <div className="new-in-card-price">
                      <span className={product.compareAt ? "sale-price" : ""}>
                        {hasPriceRange(product) ? "From " : ""}
                        {formatMoney(productPrice(product))}
                      </span>
                      {product.compareAt && <del>{formatMoney(product.compareAt)}</del>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {count > 1 && (
          <button
            type="button"
            className="new-in-runway-arrow is-next"
            onClick={() => step(1)}
            aria-label="Next new arrival"
            data-track="new-in-carousel:next"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9.5 6.5 15 12l-5.5 5.5" />
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}
