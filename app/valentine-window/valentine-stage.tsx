"use client";
/* eslint-disable @next/next/no-img-element */

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Product } from "../data";
import { productPrice } from "../product-pricing";
import { stockForSize } from "../product-inventory";
import { getDiscountState } from "../commerce";
import { useStore } from "../store-provider";
import { useSavedItems } from "../saved-items";

export type FloatingProp = {
  src: string;
  slot: "f1" | "f2" | "f3" | "f4" | "f5" | "f6";
  depth: number;
  blur?: number;
  rotate?: number;
};

export type ValentineMood = {
  id: "1" | "2" | "3";
  shortLabel: string;
  eyebrow: string;
  headline: string;
  headlineAccent: string;
  description: string;
  worldColor: string;
  worldGlow: string;
  darkSurface: string;
  cutoutSrc: string;
  walkFrames: [string, string, string, string];
  editHref: string;
  product: Product;
  craftTitle: string;
  craftScript: string;
  craftPoints: Array<{ title: string; detail: string }>;
  props: FloatingProp[];
  defaultAccessorySlug: string;
};

export type PopOutMoment = {
  badgeTop: string;
  badgeBottom: string;
  eyebrow: string;
  title: string;
  note: string;
  cardColor: string;
  cutoutSrc: string;
  accentPropSrc: string;
  isAccessory?: boolean;
  product: Product;
};

export type StylingAccessory = {
  product: Product;
  cutoutSrc: string;
  slotClass: "slot-bag" | "slot-clutch" | "slot-heel" | "slot-necklace";
  shortTitle: string;
};

export function ValentineInteractiveExperience({
  moods,
  moments,
  accessories,
  hideLegacyStyler = false,
}: {
  moods: ValentineMood[];
  moments: PopOutMoment[];
  accessories: StylingAccessory[];
  hideLegacyStyler?: boolean;
}) {
  const { addItem, addItems, openCart, formatMoney, trackEvent } = useStore();
  const { saved, toggle } = useSavedItems();

  const [activeId, setActiveId] = useState<ValentineMood["id"]>(moods[0]?.id ?? "1");
  const [autoPaused, setAutoPaused] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const activeMood = useMemo(
    () => moods.find((m) => m.id === activeId) ?? moods[0],
    [moods, activeId],
  );

  // Selected dress sizes per mood (always picks an in-stock size)
  const [dressSizes, setDressSizes] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      moods.map((m) => {
        const available = (m.product.sizes || []).filter(
          (sz) => stockForSize({ slug: m.product.slug, stock: m.product.stock }, sz) !== 0,
        );
        const pool = available.length ? available : m.product.sizes || [];
        return [
          m.id,
          pool.includes("M") ? "M" : pool.includes("S") ? "S" : pool[0] || "One Size",
        ];
      }),
    ),
  );

  // Selected accessories in Scene 4 ("Style Her Date-Night Look")
  const [pickedSlugs, setPickedSlugs] = useState<string[]>(() => {
    const initial: string[] = [];
    const firstBag = moods[0]?.defaultAccessorySlug;
    if (firstBag && accessories.some((a) => a.product.slug === firstBag)) initial.push(firstBag);
    const heel = accessories.find((a) => a.product.category === "Shoes");
    if (heel) initial.push(heel.product.slug);
    return initial;
  });

  const [accessorySizes, setAccessorySizes] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      accessories.map((a) => {
        const available = (a.product.sizes || []).filter(
          (sz) => stockForSize({ slug: a.product.slug, stock: a.product.stock }, sz) !== 0,
        );
        const pool = available.length ? available : a.product.sizes || [];
        return [
          a.product.slug,
          pool.includes("7") ? "7" : pool.includes("38") ? "38" : pool[0] || "One Size",
        ];
      }),
    ),
  );

  const [stagePulse, setStagePulse] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Sync root world CSS variables whenever active mood changes
  const stageRootRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const heroShadowRef = useRef<HTMLDivElement>(null);
  const vagaRef = useRef<HTMLDivElement>(null);
  const viajanteRef = useRef<HTMLDivElement>(null);
  const floorShadowRef = useRef<HTMLSpanElement>(null);
  const stopRef = useRef<HTMLDivElement>(null);
  const stopShadowRef = useRef<HTMLDivElement>(null);
  const stopHaloRef = useRef<HTMLSpanElement>(null);
  const atelierRef = useRef<HTMLElement>(null);
  const [arrivedAtStop, setArrivedAtStop] = useState(false);
  const [travelEnabled, setTravelEnabled] = useState(false);
  const [litPoints, setLitPoints] = useState(3);

  const switchMood = useCallback(
    (nextId: ValentineMood["id"], manual = false) => {
      if (manual) setAutoPaused(true);
      setActiveId((prev) => {
        if (prev === nextId) return prev;
        const nextMood = moods.find((m) => m.id === nextId);
        if (nextMood) {
          // Swap the default bag to match the new mood while keeping heels/jewelry
          setPickedSlugs((curr) => {
            const withoutBags = curr.filter((slug) => {
              const acc = accessories.find((a) => a.product.slug === slug);
              return acc && acc.product.category !== "Bags";
            });
            return accessories.some((a) => a.product.slug === nextMood.defaultAccessorySlug)
              ? [nextMood.defaultAccessorySlug, ...withoutBags]
              : withoutBags;
          });
        }
        return nextId;
      });
    },
    [moods, accessories],
  );

  // Auto-cycle moods every 4.6s ONLY while user is near top of page
  useEffect(() => {
    if (autoPaused || moods.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (window.scrollY > 70 || document.hidden) return;
      setActiveId((curr) => {
        const idx = moods.findIndex((m) => m.id === curr);
        const next = moods[(idx + 1) % moods.length];
        return next ? next.id : curr;
      });
    }, 4600);
    return () => window.clearInterval(timer);
  }, [autoPaused, moods]);

  // Mouse depth parallax on Hero & Atelier (with 1/4 cast shadow ratio)
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (reduce || !finePointer) return;

    const attachParallax = (el: HTMLElement | null) => {
      if (!el) return () => {};
      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const mx = ((e.clientX - r.left) / r.width) * 2 - 1;
        const my = ((e.clientY - r.top) / r.height) * 2 - 1;
        el.style.setProperty("--mx", mx.toFixed(3));
        el.style.setProperty("--my", my.toFixed(3));
      };
      const onLeave = () => {
        el.style.setProperty("--mx", "0");
        el.style.setProperty("--my", "0");
      };
      el.addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("pointerleave", onLeave, { passive: true });
      return () => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
      };
    };

    const cleanHero = attachParallax(heroRef.current);
    const cleanAtelier = attachParallax(atelierRef.current);
    return () => {
      cleanHero();
      cleanAtelier();
    };
  }, []);

  // Natural Runway Walk Handoff (Spring-damped scroll timeline + 4-phase editorial stride sequence + grounded floor shadow)
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desktopMq = window.matchMedia("(min-width: 861px)");
    const vaga = vagaRef.current;
    const viajante = viajanteRef.current;
    const stop = stopRef.current;
    if (!vaga || !viajante || !stop || reduce) {
      queueMicrotask(() => {
        setTravelEnabled(false);
        setArrivedAtStop(true);
      });
      return;
    }

    type Pt = { cx: number; by: number; w: number; h: number; scrollAt: number };
    let pts: [Pt, Pt] | null = null;
    let targetT = 0;
    let currentT = 0;
    let animRaf = 0;
    let initialized = false;
    let lastArrived = false;

    const docPos = (el: HTMLElement) => {
      let x = 0;
      let y = 0;
      let node: HTMLElement | null = el;
      while (node) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      return { cx: x + el.offsetWidth / 2, by: y + el.offsetHeight, w: el.offsetWidth, h: el.offsetHeight };
    };

    const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
    const smooth = (t: number) => t * t * (3 - 2 * t);
    const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    let activePoseIdx = 0;

    const resolvePoseIndex = (t: number, prevIdx: number) => {
      // 4 runway poses with 1.5% hysteresis deadband so pausing at ANY scroll pixel settles cleanly to ONE sharp 100%-opaque pose (zero ghost limbs)
      const thresholds = [0.11, 0.45, 0.79];
      let next = 0;
      for (let i = 0; i < thresholds.length; i++) {
        const boundary = thresholds[i] + (prevIdx > i ? -0.015 : 0.015);
        if (t >= boundary) next = i + 1;
      }
      return next;
    };

    const applyWalkFrames = (t: number, force = false) => {
      const nextPose = resolvePoseIndex(t, activePoseIdx);
      if (!force && nextPose === activePoseIdx) return;
      const steppingForward = nextPose >= activePoseIdx;
      activePoseIdx = nextPose;

      const figures = viajante.querySelectorAll<HTMLElement>(".vw-cutout-figure");
      figures.forEach((fig) => {
        const frames = fig.querySelectorAll<HTMLImageElement>(".vw-walk-frame");
        frames.forEach((img, idx) => {
          const isCurrent = idx === nextPose;
          img.style.opacity = isCurrent ? "1" : "0";
          img.style.transform = isCurrent
            ? "translate3d(0, 0, 0)"
            : `translate3d(${steppingForward ? "-3px" : "3px"}, 0, 0)`;
        });
      });
    };

    const getHeaderHeight = () =>
      document.querySelector<HTMLElement>(".site-header")?.offsetHeight || 148;

    const renderWalkAt = (t: number, forceFrames = false) => {
      if (!pts) return;
      const [a, b] = pts;
      const done = t >= 0.996;
      if (done !== lastArrived) {
        lastArrived = done;
        setArrivedAtStop(done);
      }

      applyWalkFrames(t, forceFrames);

      const envelope = Math.sin(t * Math.PI);
      if (heroShadowRef.current) {
        const heroOp = (1 - smooth(clamp(t * 1.5, 0, 1))) * 0.34;
        heroShadowRef.current.style.opacity = heroOp.toFixed(3);
      }
      if (stopShadowRef.current) {
        const stopOp = smooth(clamp((t - 0.42) / 0.58, 0, 1)) * 0.38;
        stopShadowRef.current.style.opacity = stopOp.toFixed(3);
      }
      if (stopHaloRef.current) {
        const haloOp = smooth(clamp((t - 0.52) / 0.48, 0, 1));
        stopHaloRef.current.style.opacity = haloOp.toFixed(3);
        stopHaloRef.current.style.transform = `translateX(-50%) scale(${(0.76 + haloOp * 0.24).toFixed(3)})`;
      }

      if (done) {
        viajante.style.opacity = "0";
        return;
      }

      viajante.style.opacity = "1";
      // Curved natural runway trajectory: eases softly off Hero mark, arcs forward in 3D space, settles into Atelier
      const sx = easeInOutCubic(t);
      // Front-responsive vertical progression so she steps forward down the page immediately with scroll
      const sy = Math.pow(t, 0.84);
      const runwayArcX = envelope * 26;
      const cx = a.cx + (b.cx - a.cx) * sx + runwayArcX;

      // 3 natural human runway steps: gentle vertical gait rise & natural ±1.1° shoulder/hip counter-sway
      const stepPhase = t * Math.PI * 3;
      const gaitBobY = -Math.abs(Math.sin(stepPhase)) * 8.5 * envelope;
      const naturalSwayDeg = Math.sin(stepPhase) * 1.1 * envelope;

      // Subtle 3D camera-approach swell in mid-walk before settling to exact Atelier scale
      const baseW = a.w + (b.w - a.w) * sx;
      const baseScale = a.w > 0 ? baseW / a.w : 1;
      const depthScale = baseScale * (1 + envelope * 0.042);

      // Guarantee full head-to-heel visibility below the sticky header at every scroll pixel until final Atelier lock-in
      const rawBy = a.by + (b.by - a.by) * sy;
      const virtualScrollY = a.scrollAt + (b.scrollAt - a.scrollAt) * t;
      const headerClearance = getHeaderHeight() + 18;
      const minUnclippedBy = virtualScrollY + headerClearance + a.h * depthScale - gaitBobY;
      const lockInBlend = smooth(clamp((t - 0.82) / 0.18, 0, 1));
      const safeBy = Math.max(rawBy, minUnclippedBy);
      const by = safeBy + (b.by - safeBy) * lockInBlend;

      viajante.style.transform = `translate3d(${(cx - a.cx).toFixed(2)}px, ${(by - a.by + gaitBobY).toFixed(2)}px, 0) rotate(${naturalSwayDeg.toFixed(2)}deg) scale(${depthScale.toFixed(4)})`;

      if (floorShadowRef.current) {
        const strideSpread = 1 + Math.abs(Math.sin(stepPhase)) * 0.2 * envelope;
        const shadowOp = 0.28 + envelope * 0.16;
        floorShadowRef.current.style.opacity = shadowOp.toFixed(3);
        floorShadowRef.current.style.transform = `translate3d(0, ${(-gaitBobY * 0.72).toFixed(1)}px, 0) scaleX(${strideSpread.toFixed(3)})`;
      }
    };

    const tick = () => {
      animRaf = 0;
      const diff = targetT - currentT;
      if (Math.abs(diff) <= 0.0008) {
        currentT = targetT;
        renderWalkAt(currentT);
        return;
      }
      currentT += diff * 0.17;
      renderWalkAt(currentT);
      animRaf = window.requestAnimationFrame(tick);
    };

    const syncTargetFromScroll = (snap = false) => {
      if (!pts) return;
      const [a, b] = pts;
      const span = Math.max(140, b.scrollAt - a.scrollAt);
      targetT = clamp((window.scrollY - a.scrollAt) / span, 0, 1);
      if (snap || !initialized) {
        initialized = true;
        currentT = targetT;
        renderWalkAt(currentT, true);
        return;
      }
      if (!animRaf) {
        animRaf = window.requestAnimationFrame(tick);
      }
    };

    const updateAtelierPoints = () => {
      const sec = atelierRef.current;
      if (!sec) return;
      const r = sec.getBoundingClientRect();
      const progress = clamp((window.innerHeight * 0.78 - r.top) / Math.max(240, r.height * 0.62), 0, 1);
      setLitPoints(Math.max(1, Math.min(3, Math.ceil(progress * 3))));
    };

    const measure = () => {
      if (!desktopMq.matches) {
        setTravelEnabled(false);
        setArrivedAtStop(true);
        pts = null;
        if (animRaf) {
          window.cancelAnimationFrame(animRaf);
          animRaf = 0;
        }
        viajante.style.transform = "";
        viajante.style.opacity = "";
        return;
      }
      setTravelEnabled(true);
      const p0 = docPos(vaga);
      const p1 = docPos(stop);
      const headerH = getHeaderHeight();
      const visibleCenterY = headerH + Math.max(320, window.innerHeight - headerH) * 0.52;
      const stopScroll = Math.max(180, p1.by - p1.h / 2 - visibleCenterY);
      pts = [
        { ...p0, scrollAt: 0 },
        { ...p1, scrollAt: stopScroll },
      ];
      syncTargetFromScroll(true);
      updateAtelierPoints();
    };

    const onScroll = () => {
      syncTargetFromScroll(false);
      updateAtelierPoints();
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    if (document.fonts?.ready) void document.fonts.ready.then(measure);

    return () => {
      if (animRaf) window.cancelAnimationFrame(animRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      window.removeEventListener("load", measure);
    };
  }, []);

  // Scroll-reveal cascade for Pop-Out Cards (Scene 3)
  const cardsGridRef = useRef<HTMLDivElement>(null);
  const [cardsVisible, setCardsVisible] = useState(false);
  useEffect(() => {
    const el = cardsGridRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      queueMicrotask(() => setCardsVisible(true));
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setCardsVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.18 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scene 4 Styling Table calculations
  const activeDressSize = dressSizes[activeMood.id] || activeMood.product.sizes?.[0] || "One Size";
  const activeDressPrice = productPrice(activeMood.product, activeDressSize);
  const chosenAccessories = useMemo(
    () => accessories.filter((a) => pickedSlugs.includes(a.product.slug)),
    [accessories, pickedSlugs],
  );
  const lookSubtotal = useMemo(
    () =>
      activeDressPrice +
      chosenAccessories.reduce(
        (sum, acc) => sum + productPrice(acc.product, accessorySizes[acc.product.slug]),
        0,
      ),
    [activeDressPrice, chosenAccessories, accessorySizes],
  );
  const reward = getDiscountState(lookSubtotal);
  const tiers = reward.tiers;
  const topTier = tiers.at(-1)!;
  const currentTier = [...tiers].reverse().find((tier) => lookSubtotal >= tier.threshold);
  const nextTier = tiers.find((tier) => lookSubtotal < tier.threshold);
  const discountedLookTotal = currentTier ? lookSubtotal * (1 - currentTier.percent / 100) : lookSubtotal;

  const toggleAccessory = (acc: StylingAccessory) => {
    const exists = pickedSlugs.includes(acc.product.slug);
    setPickedSlugs((prev) =>
      exists ? prev.filter((s) => s !== acc.product.slug) : [...prev, acc.product.slug],
    );
    if (!exists) {
      setStagePulse(false);
      window.requestAnimationFrame(() => setStagePulse(true));
      showToast(`Paired with ${acc.shortTitle}`);
    }
  };

  const rootStyle = {
    "--vw-world": activeMood.worldColor,
    "--vw-world-glow": activeMood.worldGlow,
    "--vw-dark": activeMood.darkSurface,
  } as CSSProperties;

  return (
    <div className={`vw-experience${travelEnabled ? " vw-travel-on" : ""}`} ref={stageRootRef} style={rootStyle}>
      {/* ============ SCENE 1 — DIMENSIONAL WORLD-SWITCHING HERO ============ */}
      <section className="vw-hero" ref={heroRef} aria-label="The Valentine's Day Edit">
        <div className="vw-hero-bg" aria-hidden="true">
          <div className="vw-hero-glow" />
          <div className="vw-giant-word">VALENTINE</div>

          {/* Multi-plane floating props per mood (mouse depth parallax: close = bigger/faster/soft blur, far = calm) */}
          {moods.map((mood) => (
            <div
              key={mood.id}
              className={`vw-float-layer${mood.id === activeMood.id ? " is-active" : ""}`}
            >
              {mood.props.map((prop, idx) => (
                <div
                  key={`${mood.id}-${prop.slot}-${idx}`}
                  className={`vw-float ${prop.slot}`}
                  style={
                    {
                      "--d": prop.depth,
                      "--rot": `${prop.rotate ?? 0}deg`,
                      "--fblur": prop.blur ? `${prop.blur}px` : "0px",
                    } as CSSProperties
                  }
                >
                  <Image src={prop.src} alt="" width={220} height={220} priority={mood.id === "1"} />
                </div>
              ))}
            </div>
          ))}

          {/* Cast wall shadow moving at 1/4 of the figure parallax (Prompt #3 lesson) */}
          <div className="vw-hero-wall-shadow" ref={heroShadowRef}>
            <Image
              src={activeMood.cutoutSrc}
              alt=""
              fill
              sizes="(max-width: 860px) 70vw, 34vw"
              priority
            />
          </div>

          <div className="vw-hero-arch-floor" />
        </div>

        {/* Traveling runway-walk figure slot kept OUTSIDE .vw-hero-bg overflow:hidden so she never clips during scroll */}
        <div className="vw-vaga" id="vw-vaga" ref={vagaRef}>
          <div className="vw-viajante" id="vw-viajante" ref={viajanteRef}>
            <span className="vw-walk-floor-shadow" ref={floorShadowRef} aria-hidden="true" />
            {moods.map((mood) => {
              const isActive = mood.id === activeMood.id;
              return (
                <div
                  key={mood.id}
                  data-inteiro={isActive ? "" : undefined}
                  className={`vw-cutout-figure${isActive ? " is-active" : ""}`}
                >
                  {mood.walkFrames.map((frameSrc, frameIdx) => (
                    <img
                      key={frameSrc}
                      src={frameSrc}
                      alt={frameIdx === 0 && isActive ? mood.product.name : ""}
                      aria-hidden={frameIdx !== 0 || !isActive}
                      className={`vw-walk-frame f-${frameIdx}`}
                      style={{ opacity: frameIdx === 0 ? 1 : 0 }}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <div className="vw-wrap vw-hero-ui">
          <div className="vw-hero-copy">
            <p className="vw-eyebrow vw-gold">{activeMood.eyebrow}</p>
            <h1>
              {activeMood.headline} <i>{activeMood.headlineAccent}</i>
            </h1>
            <p className="vw-hero-desc">{activeMood.description}</p>
            <div className="vw-hero-featured-tag">
              <span>Featured look</span>
              <strong>
                {activeMood.product.name} ·{" "}
                <span suppressHydrationWarning>{formatMoney(activeDressPrice)}</span>
              </strong>
            </div>
            <div className="vw-ctas">
              <Link className="vw-btn vw-btn-glow" href={`/products/${activeMood.product.slug}`}>
                Shop This Dress
              </Link>
              <Link className="vw-btn vw-btn-line" href={activeMood.editHref}>
                Explore {activeMood.shortLabel}
              </Link>
            </div>
          </div>

          <aside className="vw-switcher-panel" aria-label="Switch Valentine mood">
            <p className="vw-switcher-label">
              <span>0{activeMood.id} / 03 · Choose your mood</span>
              <small>Changes the entire edit</small>
            </p>
            <div className="vw-switcher" role="group" aria-label="Three Valentine date-night moods">
              {moods.map((mood) => {
                const active = mood.id === activeMood.id;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    className="vw-mood-card"
                    aria-pressed={active}
                    onClick={() => switchMood(mood.id, true)}
                    style={{ "--btn-world": mood.worldColor } as CSSProperties}
                  >
                    <span className="vw-sw-thumb">
                      <Image src={mood.cutoutSrc} alt="" fill sizes="72px" />
                    </span>
                    <span className="vw-sw-label">{mood.shortLabel}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="vw-motion-pill"
              aria-pressed={autoPaused}
              onClick={() => setAutoPaused((v) => !v)}
            >
              {autoPaused ? "Resume mood cycle" : "Pause mood cycle"}
            </button>
          </aside>
        </div>
      </section>

      {/* ============ SCENE 2 — RUNWAY WALK ARRIVAL: ATELIER SPOTLIGHT ============ */}
      <section className="vw-atelier" ref={atelierRef} aria-label="Cut for candlelight">
        <div className="vw-wrap vw-atelier-grid">
          <div className="vw-stop-stage">
            {/* Golden floor spotlight ring blooming beneath her heels as she walks into her Atelier space */}
            <span className="vw-stop-halo" ref={stopHaloRef} aria-hidden="true" />

            {/* Wall shadow moving at 1/4 of mouse parallax, matched to her poised arrival pose */}
            <div className="vw-stop-wall-shadow" ref={stopShadowRef} aria-hidden="true">
              <img src={activeMood.walkFrames[3]} alt="" />
            </div>

            <div
              className={`vw-stop${arrivedAtStop ? " vw-arrived" : ""}`}
              id="vw-stop-1"
              ref={stopRef}
              data-vw-stop
            >
              {moods.map((mood) => (
                <img
                  key={mood.id}
                  src={mood.walkFrames[3]}
                  alt={mood.product.name}
                  data-inteiro={mood.id === activeMood.id ? "" : undefined}
                  className={`vw-cutout-figure${mood.id === activeMood.id ? " is-active" : ""}`}
                />
              ))}
            </div>

            {/* Real tactile prop companions resting beside the pedestal */}
            <img
              className="vw-atelier-prop p-left"
              src={activeMood.props[0]?.src || "/valentine/prop-petal-crimson.webp"}
              alt=""
              aria-hidden="true"
            />
            <img
              className="vw-atelier-prop p-right"
              src="/valentine/prop-wax-seal.webp"
              alt=""
              aria-hidden="true"
            />
          </div>

          <div className="vw-atelier-copy">
            <p className="vw-eyebrow vw-gold">The February 14 silhouette · {activeMood.shortLabel}</p>
            <h2>
              {activeMood.craftTitle} <i>{activeMood.craftScript}</i>
            </h2>
            <ul className="vw-craft-list">
              {activeMood.craftPoints.map((pt, index) => (
                <li key={pt.title} className={index < litPoints ? "is-lit" : ""}>
                  <b>0{index + 1}</b>
                  <div>
                    <strong>{pt.title}</strong>
                    <span>{pt.detail}</span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="vw-quick-dress-bar">
              <div>
                <small>Selected silhouette</small>
                <strong>
                  <Link href={`/products/${activeMood.product.slug}`}>{activeMood.product.name}</Link>
                </strong>
                <span className="vw-quick-price" suppressHydrationWarning>
                  {formatMoney(activeDressPrice)}
                </span>
              </div>
              {activeMood.product.sizes && activeMood.product.sizes.length > 1 && (
                <label className="vw-size-pill">
                  <span>Size</span>
                  <select
                    aria-label={`Choose size for ${activeMood.product.name}`}
                    value={activeDressSize}
                    onChange={(e) =>
                      setDressSizes((prev) => ({ ...prev, [activeMood.id]: e.target.value }))
                    }
                  >
                    {activeMood.product.sizes.map((sz) => {
                      const out =
                        stockForSize({ slug: activeMood.product.slug, stock: activeMood.product.stock }, sz) === 0;
                      return (
                        <option key={sz} value={sz} disabled={out}>
                          {out ? `${sz} (Sold Out)` : sz}
                        </option>
                      );
                    })}
                  </select>
                </label>
              )}
              <button
                type="button"
                className="vw-btn vw-btn-glow"
                onClick={() => {
                  addItem(activeMood.product, {
                    size: activeDressSize,
                    color: activeMood.product.colorNames?.[0] || activeMood.shortLabel,
                    quantity: 1,
                  });
                  openCart();
                }}
              >
                Add to Bag
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ============ SCENE 3 — POP-OUT VALENTINE CARDS ("FOUR MOMENTS, FOUR ICONS") ============ */}
      <section className="vw-moments-sec" id="moments" aria-label="Valentine moments and icons">
        <div className="vw-wrap">
          <div className="vw-head">
            <div>
              <p className="vw-eyebrow vw-berry">Dressed for the calendar &amp; gifted by heart</p>
              <h2>Four moments, four icons</h2>
            </div>
            <Link className="vw-u-link" href="/valentine">
              Shop all Valentine pieces
            </Link>
          </div>

          <div
            className={`vw-pop-cards${cardsVisible ? " is-visible" : ""}`}
            ref={cardsGridRef}
          >
            {moments.map((item, idx) => {
              const isSaved = saved.includes(item.product.slug);
              return (
                <article
                  key={item.product.slug}
                  className={`vw-pop-card${item.isAccessory ? " is-accessory" : ""}`}
                  style={
                    {
                      "--card-bg": item.cardColor,
                      "--card-delay": `${idx * 95}ms`,
                    } as CSSProperties
                  }
                >
                  <span className="vw-pop-badge">
                    <b>{item.badgeTop}</b>
                    <small>{item.badgeBottom}</small>
                  </span>

                  <Link
                    href={`/products/${item.product.slug}`}
                    className="vw-pop-figure"
                    aria-label={`View ${item.product.name}`}
                  >
                    <img
                      src={item.cutoutSrc}
                      alt={item.product.name}
                      data-inteiro
                      loading="lazy"
                    />
                    <img
                      className="vw-pop-accent"
                      src={item.accentPropSrc}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                    />
                  </Link>

                  <div className="vw-pop-body">
                    <p className="vw-pop-eyebrow">{item.eyebrow}</p>
                    <h3>
                      <Link href={`/products/${item.product.slug}`}>{item.title}</Link>
                    </h3>
                    <p className="vw-pop-note">{item.note}</p>
                    <div className="vw-pop-foot">
                      <span className="vw-pop-price" suppressHydrationWarning>
                        {item.product.name} · <b>{formatMoney(item.product.price)}</b>
                      </span>
                      <button
                        type="button"
                        className="vw-plus-btn"
                        aria-pressed={isSaved}
                        aria-label={
                          isSaved
                            ? `Remove ${item.product.name} from saved items`
                            : `Save ${item.product.name} to wishlist`
                        }
                        onClick={() => {
                          const nowSaved = toggle(item.product.slug);
                          if (nowSaved) {
                            trackEvent("save_item", {
                              slug: item.product.slug,
                              category: item.product.category,
                              source: "valentine-card",
                            });
                          }
                          showToast(
                            nowSaved
                              ? `Saved ${item.product.name} to your AMB wishlist`
                              : `Removed ${item.product.name} from saved items`,
                          );
                        }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ SCENE 4 — LEGACY STYLING TABLE (hidden when upgraded Wardrobe Builder is active) ============ */}
      {!hideLegacyStyler && (
      <section className="vw-styler-sec" id="style-look" aria-label="Style her Valentine look">
        <div className="vw-styler-watermark" aria-hidden="true">
          PAIRINGS
        </div>
        <div className="vw-wrap vw-styler-grid">
          <div className={`vw-styler-stage${stagePulse ? " is-pulsed" : ""}`}>
            <div className="vw-styler-shadow" aria-hidden="true">
              <img src={activeMood.cutoutSrc} alt="" />
            </div>
            <img
              className="vw-styler-dress"
              src={activeMood.cutoutSrc}
              alt={activeMood.product.name}
              data-inteiro
            />
            {accessories.map((acc) => {
              const active = pickedSlugs.includes(acc.product.slug);
              return (
                <div
                  key={acc.product.slug}
                  className={`vw-dropped-acc ${acc.slotClass}${active ? " is-landed" : ""}`}
                  aria-hidden={!active}
                >
                  <img src={acc.cutoutSrc} alt={active ? acc.product.name : ""} data-inteiro />
                </div>
              );
            })}
          </div>

          <div className="vw-styler-panel">
            <p className="vw-eyebrow vw-berry">Interactive styling · Spend &amp; Save</p>
            <h2>
              Build her <i>February 14</i> look
            </h2>
            <p className="vw-styler-lead">
              Tap pieces to drop them onto the styling stage alongside the{" "}
              <b>{activeMood.product.name}</b>. Every piece unlocks automatic Spend &amp; Save tiers at checkout.
            </p>

            <div className="vw-acc-toggles" role="group" aria-label="Toggle date-night accessories">
              {accessories.map((acc) => {
                const on = pickedSlugs.includes(acc.product.slug);
                const sizes = acc.product.sizes?.length ? acc.product.sizes : ["One Size"];
                const selectedSize = accessorySizes[acc.product.slug] || sizes[0];
                return (
                  <div key={acc.product.slug} className={`vw-acc-choice${on ? " is-on" : ""}`}>
                    <button
                      type="button"
                      className="vw-acc-toggle-main"
                      aria-pressed={on}
                      onClick={() => toggleAccessory(acc)}
                    >
                      <span className="vw-acc-thumb">
                        <Image src={acc.cutoutSrc} alt="" fill sizes="64px" />
                      </span>
                      <span className="vw-acc-meta">
                        <strong>{acc.shortTitle}</strong>
                        <small suppressHydrationWarning>
                          {formatMoney(productPrice(acc.product, selectedSize))}
                        </small>
                      </span>
                      <span className="vw-acc-check" aria-hidden="true">
                        {on ? "✓" : "+"}
                      </span>
                    </button>
                    {on && sizes.length > 1 && (
                      <div className="vw-acc-size-row">
                        <label>
                          <span>Size:</span>
                          <select
                            aria-label={`Size for ${acc.product.name}`}
                            value={selectedSize}
                            onChange={(e) =>
                              setAccessorySizes((prev) => ({
                                ...prev,
                                [acc.product.slug]: e.target.value,
                              }))
                            }
                          >
                            {sizes.map((sz) => {
                              const out =
                                stockForSize({ slug: acc.product.slug, stock: acc.product.stock }, sz) === 0;
                              return (
                                <option key={sz} value={sz} disabled={out}>
                                  {out ? `${sz} (Sold Out)` : sz}
                                </option>
                              );
                            })}
                          </select>
                        </label>
                        <Link href={`/products/${acc.product.slug}`}>Details</Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="vw-look-meter-box">
              <div className="vw-look-total">
                <span>
                  Styled look ({1 + chosenAccessories.length} piece{chosenAccessories.length ? "s" : ""})
                </span>
                <span suppressHydrationWarning>
                  {currentTier && <s>{formatMoney(lookSubtotal)}</s>}
                  <b>{formatMoney(discountedLookTotal)}</b>
                </span>
              </div>
              <div className="vw-meter-bar">
                <i style={{ width: `${Math.min(100, (lookSubtotal / topTier.threshold) * 100)}%` }} />
              </div>
              <div className="vw-meter-ticks">
                {tiers.map((tier) => (
                  <span key={tier.threshold} className={lookSubtotal >= tier.threshold ? "hit" : ""}>
                    ${tier.threshold} · {tier.percent}%
                  </span>
                ))}
              </div>
              <p className="vw-meter-msg" suppressHydrationWarning>
                {nextTier ? (
                  <>
                    Add <b>{formatMoney(nextTier.threshold - lookSubtotal)}</b> more to unlock{" "}
                    <b>{nextTier.percent}% off</b>
                    {currentTier ? ` (saving ${currentTier.percent}% right now)` : ""}.
                  </>
                ) : (
                  <>
                    Maximum <b>{topTier.percent}% Spend &amp; Save</b> unlocked automatically.
                  </>
                )}
              </p>
            </div>

            <div className="vw-styler-actions">
              <button
                type="button"
                className="vw-btn vw-btn-ink vw-grow"
                onClick={() => {
                  addItems([
                    {
                      product: activeMood.product,
                      options: {
                        size: activeDressSize,
                        color: activeMood.product.colorNames?.[0] || activeMood.shortLabel,
                        quantity: 1,
                      },
                    },
                    ...chosenAccessories.map((acc) => ({
                      product: acc.product,
                      options: {
                        size: accessorySizes[acc.product.slug] || acc.product.sizes?.[0] || "One Size",
                        color: acc.product.colorNames?.[0] || "Selected",
                        quantity: 1,
                      },
                    })),
                  ]);
                  openCart();
                }}
              >
                Add Styled Look to Bag
              </button>
              {chosenAccessories.length > 0 && (
                <button
                  type="button"
                  className="vw-btn vw-btn-outline-dark"
                  onClick={() => setPickedSlugs([])}
                >
                  Dress Only
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Live non-blocking toast */}
      <div
        className={`vw-toast${toast ? " is-shown" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toast}
      </div>
    </div>
  );
}
