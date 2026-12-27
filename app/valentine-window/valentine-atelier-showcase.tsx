"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { MarketCode } from "../commerce";
import { getDiscountState } from "../commerce";
import { localizedPath } from "../market-path";
import { stockForSize } from "../product-inventory";
import { productPrice } from "../product-pricing";
import { useStore } from "../store-provider";
import type {
  ValentineCastLook,
  ValentineItem,
  ValentineWardrobeData,
  WardrobeMode,
  WardrobePreset,
} from "./valentine-curations";

type ShelfKey = "dress" | "layer" | "top" | "bottom" | "bag" | "heel" | "jewelry";

const SHELF_META: Record<ShelfKey, { label: string; short: string; optional?: boolean }> = {
  dress: { label: "Dresses & Sets", short: "Dress" },
  layer: { label: "Coats & Knits", short: "Layer", optional: true },
  top: { label: "Tops & Knitwear", short: "Top" },
  bottom: { label: "Skirts & Trousers", short: "Bottom" },
  bag: { label: "Handbags & Clutches", short: "Bag" },
  heel: { label: "Heels & Pumps", short: "Heels" },
  jewelry: { label: "Jewelry & Accents", short: "Jewelry" },
};

function safePrice(item: ValentineItem, chosenSize?: string): number {
  const size = chosenSize || item.defaultSize;
  try {
    return productPrice(item.product, size);
  } catch {
    return item.product.price;
  }
}

function availableSizesFor(item: ValentineItem): string[] {
  const raw = item.product.sizes?.length ? item.product.sizes : ["One Size"];
  if (!item.product.sizePrices) return raw;
  const matched = raw.filter((sz) => Object.prototype.hasOwnProperty.call(item.product.sizePrices, sz));
  return matched.length ? matched : raw;
}

/* ============================================================================
 * Interactive Draggable Shelf Row (HIGZ-inspired tactile wardrobe shelf)
 * ========================================================================== */
function WardrobeShelfRow({
  slotKey,
  items,
  selectedSlug,
  disabled,
  optionalEnabled,
  onToggleOptional,
  onSelect,
  market,
  formatMoney,
  spinPulse,
}: {
  slotKey: ShelfKey;
  items: ValentineItem[];
  selectedSlug: string;
  disabled?: boolean;
  optionalEnabled?: boolean;
  onToggleOptional?: () => void;
  onSelect: (slug: string) => void;
  market: MarketCode;
  formatMoney: (usd: number) => string;
  spinPulse: number;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [hoveredItem, setHoveredItem] = useState<ValentineItem | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const activeItem = useMemo(
    () => items.find((i) => i.product.slug === selectedSlug) || items[0],
    [items, selectedSlug],
  );
  const previewItem = hoveredItem || activeItem;
  const meta = SHELF_META[slotKey];

  // Center newly selected item smoothly on remix or preset change
  useEffect(() => {
    const row = rowRef.current;
    if (!row || !selectedSlug) return;
    const btn = row.querySelector<HTMLElement>(`[data-slug="${CSS.escape(selectedSlug)}"]`);
    if (!btn) return;
    const targetLeft = btn.offsetLeft - row.clientWidth / 2 + btn.offsetWidth / 2;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({ left: Math.max(0, targetLeft), behavior: reduced ? "auto" : "smooth" });
  }, [selectedSlug, spinPulse]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const row = rowRef.current;
    if (!row) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: row.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const row = rowRef.current;
    if (!row) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 5) {
      dragState.current.moved = true;
      setIsDragging(true);
      row.scrollLeft = dragState.current.scrollLeft - dx;
    }
  };

  const endDrag = () => {
    dragState.current.active = false;
    window.setTimeout(() => {
      setIsDragging(false);
      dragState.current.moved = false;
    }, 40);
  };

  const nudge = (dir: -1 | 1) => {
    const row = rowRef.current;
    if (!row) return;
    row.scrollBy({ left: dir * Math.max(260, row.clientWidth * 0.68), behavior: "smooth" });
  };

  return (
    <div className={`vw-shelf${disabled ? " is-muted" : ""}`} data-slot={slotKey}>
      <div className="vw-shelf-tag">
        <div className="vw-shelf-top-line">
          <span className="vw-shelf-pill">{meta.label}</span>
          <i className="vw-shelf-count">{items.length}</i>
        </div>

        {meta.optional && onToggleOptional && (
          <button
            type="button"
            className={`vw-shelf-opt-toggle${optionalEnabled ? " is-on" : ""}`}
            aria-pressed={optionalEnabled}
            onClick={onToggleOptional}
          >
            {optionalEnabled ? "Included · Remove" : "Optional · Add Layer"}
          </button>
        )}

        {previewItem && (
          <Link
            className="vw-shelf-now"
            href={localizedPath(`/products/${previewItem.product.slug}`, market)}
          >
            <b>{previewItem.product.name}</b>
            <span suppressHydrationWarning>
              {formatMoney(previewItem.product.price)} <i>· {previewItem.colorLabel}</i>
            </span>
          </Link>
        )}
      </div>

      <div className="vw-shelf-stage">
        <div
          ref={rowRef}
          className={`vw-shelf-row${isDragging ? " is-dragging" : ""}`}
          role="radiogroup"
          aria-label={meta.label}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={() => {
            endDrag();
            setHoveredItem(null);
          }}
        >
          <div className="vw-shelf-track">
            {items.map((item, idx) => {
              const selected = !disabled && item.product.slug === selectedSlug;
              return (
                <button
                  key={item.product.slug}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-slug={item.product.slug}
                  className={`vw-shelf-item${selected ? " is-on" : ""}`}
                  style={{ "--item-tint": item.accentTint } as CSSProperties}
                  aria-label={`${item.product.name}, ${item.colorLabel}, ${formatMoney(item.product.price)}`}
                  onPointerEnter={() => setHoveredItem(item)}
                  onFocus={() => setHoveredItem(item)}
                  onClick={() => {
                    if (dragState.current.moved) return;
                    if (disabled && onToggleOptional) onToggleOptional();
                    onSelect(item.product.slug);
                  }}
                >
                  <span className="vw-shelf-thumb">
                    <img
                      src={item.image}
                      alt=""
                      loading={idx < 8 ? "eager" : "lazy"}
                      decoding="async"
                      draggable={false}
                    />
                  </span>
                  {selected && <span className="vw-shelf-on-tag">On</span>}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="vw-shelf-nav prev"
          aria-label={`Scroll ${meta.label} left`}
          onClick={() => nudge(-1)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 3 5 8l5 5" />
          </svg>
        </button>
        <button
          type="button"
          className="vw-shelf-nav next"
          aria-label={`Scroll ${meta.label} right`}
          onClick={() => nudge(1)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m6 3 5 5-5 5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * Main Combined Interactive Atelier Showcase (Sections A, B & C)
 * ========================================================================== */
export function ValentineAtelierShowcase({
  castLooks,
  wardrobe,
  spinIcons,
  market,
}: {
  castLooks: ValentineCastLook[];
  wardrobe: ValentineWardrobeData;
  spinIcons: ValentineItem[];
  market: MarketCode;
}) {
  const { addItem, addItems, openCart, formatMoney, trackEvent } = useStore();
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const wardrobeSectionRef = useRef<HTMLElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // =========================================================================
  // SECTION A — EDITORIAL CAST ("Worn in the Round · Turn to Inspect")
  // =========================================================================
  const [activeCastIdx, setActiveCastIdx] = useState(0);
  const [castAngleByIdx, setCastAngleByIdx] = useState<Record<number, number>>({});
  const castDrag = useRef<{ idx: number; startX: number; baseAngle: number; active: boolean }>({
    idx: -1,
    startX: 0,
    baseAngle: 0,
    active: false,
  });

  const activeCast = castLooks[activeCastIdx] || castLooks[0];
  const castSubtotal = useMemo(
    () => (activeCast ? activeCast.pieces.reduce((sum, item) => sum + item.product.price, 0) : 0),
    [activeCast],
  );
  const castDiscount = useMemo(() => getDiscountState(castSubtotal), [castSubtotal]);
  const castActiveTier = useMemo(
    () => [...castDiscount.tiers].reverse().find((t) => castSubtotal >= t.threshold),
    [castDiscount.tiers, castSubtotal],
  );
  const castDiscountedTotal = castActiveTier
    ? castSubtotal * (1 - castActiveTier.percent / 100)
    : castSubtotal;

  const setFigureAngle = useCallback((idx: number, angleIndex: number, len: number) => {
    if (len <= 1) return;
    const mod = ((angleIndex % len) + len) % len;
    setCastAngleByIdx((prev) => (prev[idx] === mod ? prev : { ...prev, [idx]: mod }));
  }, []);

  // =========================================================================
  // SECTION B — DUAL-MODE WARDROBE CABINET ("Get Dressed / Your Look")
  // =========================================================================
  const initialPreset = wardrobe.presets[0];
  const [mode, setMode] = useState<WardrobeMode>(initialPreset?.mode ?? "dress");
  const [includeLayer, setIncludeLayer] = useState<boolean>(Boolean(initialPreset?.includeLayer));
  const [slots, setSlots] = useState<Record<ShelfKey, string>>(() => ({
    dress: initialPreset?.slots.dress || wardrobe.shelves.dress[0]?.product.slug || "",
    layer: initialPreset?.slots.layer || wardrobe.shelves.layer[0]?.product.slug || "",
    top: wardrobe.shelves.top[0]?.product.slug || "",
    bottom: wardrobe.shelves.bottom[0]?.product.slug || "",
    bag: initialPreset?.slots.bag || wardrobe.shelves.bag[0]?.product.slug || "",
    heel: initialPreset?.slots.heel || wardrobe.shelves.heel[0]?.product.slug || "",
    jewelry: initialPreset?.slots.jewelry || wardrobe.shelves.jewelry[0]?.product.slug || "",
  }));
  const [fieldColor, setFieldColor] = useState(initialPreset?.fieldColor || "#5E0B18");
  const [fieldTint, setFieldTint] = useState(initialPreset?.fieldTint || "#F7EAEB");
  const [wipeKey, setWipeKey] = useState(0);
  const [spinPulse, setSpinPulse] = useState(0);
  const [landedSlot, setLandedSlot] = useState<ShelfKey | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});

  // Build quick lookup map across all shelf items
  const allWardrobeItems = useMemo(() => {
    const map = new Map<string, ValentineItem>();
    for (const list of Object.values(wardrobe.shelves)) {
      for (const item of list) map.set(item.product.slug, item);
    }
    return map;
  }, [wardrobe.shelves]);

  const activeShelfKeys: ShelfKey[] = useMemo(
    () =>
      mode === "dress"
        ? ["dress", "layer", "bag", "heel", "jewelry"]
        : ["top", "bottom", "bag", "heel", "jewelry"],
    [mode],
  );

  const activeOutfitEntries = useMemo(() => {
    const keys: ShelfKey[] =
      mode === "dress"
        ? includeLayer
          ? ["dress", "layer", "bag", "heel", "jewelry"]
          : ["dress", "bag", "heel", "jewelry"]
        : ["top", "bottom", "bag", "heel", "jewelry"];
    return keys
      .map((key) => {
        const slug = slots[key];
        const item = allWardrobeItems.get(slug) || wardrobe.shelves[key][0];
        return item ? { slotKey: key, item } : null;
      })
      .filter((x): x is { slotKey: ShelfKey; item: ValentineItem } => Boolean(x));
  }, [mode, includeLayer, slots, allWardrobeItems, wardrobe.shelves]);

  const modePresets = useMemo(
    () => wardrobe.presets.filter((p) => p.mode === mode),
    [wardrobe.presets, mode],
  );

  const matchedPreset = useMemo(() => {
    return modePresets.find((preset) => {
      if (mode === "dress") {
        return (
          preset.slots.dress === slots.dress &&
          Boolean(preset.includeLayer) === includeLayer &&
          (!includeLayer || preset.slots.layer === slots.layer) &&
          preset.slots.bag === slots.bag &&
          preset.slots.heel === slots.heel &&
          preset.slots.jewelry === slots.jewelry
        );
      }
      return (
        preset.slots.top === slots.top &&
        preset.slots.bottom === slots.bottom &&
        preset.slots.bag === slots.bag &&
        preset.slots.heel === slots.heel &&
        preset.slots.jewelry === slots.jewelry
      );
    });
  }, [modePresets, mode, slots, includeLayer]);

  const applyPreset = (preset: WardrobePreset) => {
    setMode(preset.mode);
    if (preset.mode === "dress") {
      setIncludeLayer(Boolean(preset.includeLayer));
    }
    setSlots((prev) => ({
      ...prev,
      ...(preset.slots.dress ? { dress: preset.slots.dress } : {}),
      ...(preset.slots.layer ? { layer: preset.slots.layer } : {}),
      ...(preset.slots.top ? { top: preset.slots.top } : {}),
      ...(preset.slots.bottom ? { bottom: preset.slots.bottom } : {}),
      bag: preset.slots.bag,
      heel: preset.slots.heel,
      jewelry: preset.slots.jewelry,
    }));
    setFieldColor(preset.fieldColor);
    setFieldTint(preset.fieldTint);
    setWipeKey((k) => k + 1);
    setSpinPulse((p) => p + 1);
  };

  const switchMode = (nextMode: WardrobeMode) => {
    if (nextMode === mode) return;
    const firstForMode = wardrobe.presets.find((p) => p.mode === nextMode);
    if (firstForMode) {
      applyPreset(firstForMode);
    } else {
      setMode(nextMode);
    }
  };

  const handleSelectShelfItem = useCallback(
    (key: ShelfKey, slug: string) => {
      setSlots((prev) => ({ ...prev, [key]: slug }));
      setLandedSlot(key);
      const item = allWardrobeItems.get(slug);
      if (item && (key === "dress" || key === "top")) {
        setFieldColor(item.accentField);
        setFieldTint(item.accentTint);
        setWipeKey((k) => k + 1);
      }
      window.setTimeout(() => setLandedSlot((curr) => (curr === key ? null : curr)), 540);
    },
    [allWardrobeItems],
  );

  const handleRemix = useCallback(() => {
    const pickRandomOther = (list: ValentineItem[], current: string) => {
      if (list.length <= 1) return current;
      const candidates = list.filter((i) => i.product.slug !== current);
      const chosen = candidates[Math.floor(Math.random() * candidates.length)] || list[0];
      return chosen.product.slug;
    };
    setSlots((prev) => {
      const next: Record<ShelfKey, string> = { ...prev };
      if (mode === "dress") {
        next.dress = pickRandomOther(wardrobe.shelves.dress, prev.dress);
        if (includeLayer) next.layer = pickRandomOther(wardrobe.shelves.layer, prev.layer);
      } else {
        next.top = pickRandomOther(wardrobe.shelves.top, prev.top);
        next.bottom = pickRandomOther(wardrobe.shelves.bottom, prev.bottom);
      }
      next.bag = pickRandomOther(wardrobe.shelves.bag, prev.bag);
      next.heel = pickRandomOther(wardrobe.shelves.heel, prev.heel);
      next.jewelry = pickRandomOther(wardrobe.shelves.jewelry, prev.jewelry);
      const heroSlug = mode === "dress" ? next.dress : next.top;
      const heroItem = allWardrobeItems.get(heroSlug);
      if (heroItem) {
        setFieldColor(heroItem.accentField);
        setFieldTint(heroItem.accentTint);
      }
      return next;
    });
    setWipeKey((k) => k + 1);
    setSpinPulse((p) => p + 1);
    showToast("Fresh Valentine combination styled");
  }, [mode, includeLayer, wardrobe.shelves, allWardrobeItems, showToast]);

  const handleWearCastLook = (look: ValentineCastLook) => {
    const preset = wardrobe.presets.find((p) => p.id === look.presetId);
    if (preset) applyPreset(preset);
    wardrobeSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    showToast(`Loaded "${look.name}" into your wardrobe`);
  };

  const outfitSubtotal = useMemo(
    () =>
      activeOutfitEntries.reduce(
        (sum, { item }) => sum + safePrice(item, selectedSizes[item.product.slug]),
        0,
      ),
    [activeOutfitEntries, selectedSizes],
  );
  const reward = useMemo(() => getDiscountState(outfitSubtotal), [outfitSubtotal]);
  const topTier = reward.tiers.at(-1)!;
  const currentTier = useMemo(
    () => [...reward.tiers].reverse().find((tier) => outfitSubtotal >= tier.threshold),
    [reward.tiers, outfitSubtotal],
  );
  const nextTier = useMemo(
    () => reward.tiers.find((tier) => outfitSubtotal < tier.threshold),
    [reward.tiers, outfitSubtotal],
  );
  const outfitDiscounted = currentTier
    ? outfitSubtotal * (1 - currentTier.percent / 100)
    : outfitSubtotal;

  const bagCompleteOutfit = () => {
    addItems(
      activeOutfitEntries.map(({ item }) => ({
        product: item.product,
        options: {
          size: selectedSizes[item.product.slug] || item.defaultSize,
          color: item.colorLabel,
          quantity: 1,
        },
      })),
    );
    trackEvent("style_look_add", {
      slug: activeOutfitEntries[0]?.item.product.slug,
      category: activeOutfitEntries[0]?.item.product.category,
      source: "valentine-wardrobe",
      valueUsd: outfitSubtotal,
    });
    showToast(`Added ${activeOutfitEntries.length} pieces to your AMB bag`);
    openCart();
  };

  // =========================================================================
  // SECTION C — 360° / ALL-ANGLES STUDIO INSPECTOR ("See All Sides")
  // =========================================================================
  const [spinIdx, setSpinIdx] = useState(0);
  const [spinDeg, setSpinDeg] = useState(0);
  const [showInside, setShowInside] = useState(false);
  const [spinUsed, setSpinUsed] = useState(false);
  const [spinSize, setSpinSize] = useState<string>("");
  const spinDrag = useRef<{ active: boolean; startX: number; baseDeg: number }>({
    active: false,
    startX: 0,
    baseDeg: 0,
  });

  const activeSpinItem = spinIcons[spinIdx] || spinIcons[0];
  const activeSpinSize = useMemo(() => {
    if (!activeSpinItem) return "One Size";
    const valid = availableSizesFor(activeSpinItem);
    return spinSize && valid.includes(spinSize) ? spinSize : activeSpinItem.defaultSize;
  }, [activeSpinItem, spinSize]);

  const normalizedDeg = ((spinDeg % 360) + 360) % 360;
  const activeSpinAngle = useMemo(() => {
    if (!activeSpinItem) return null;
    if (showInside && activeSpinItem.insideAngle) return activeSpinItem.insideAngle;
    const angles = activeSpinItem.angles;
    if (!angles.length) return null;
    const step = 360 / angles.length;
    const idx = Math.round(normalizedDeg / step) % angles.length;
    return angles[idx] || angles[0];
  }, [activeSpinItem, showInside, normalizedDeg]);

  const selectSpinItem = (idx: number) => {
    setSpinIdx(idx);
    setSpinDeg(0);
    setShowInside(false);
    setSpinSize(spinIcons[idx]?.defaultSize || "");
  };

  const onSpinPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    setShowInside(false);
    setSpinUsed(true);
    spinDrag.current = { active: true, startX: e.clientX, baseDeg: spinDeg };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onSpinPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!spinDrag.current.active) return;
    const dx = e.clientX - spinDrag.current.startX;
    setSpinDeg(spinDrag.current.baseDeg + dx * 0.85);
  };
  const onSpinPointerUp = () => {
    if (!spinDrag.current.active) return;
    spinDrag.current.active = false;
    // Snap cleanly to the nearest real studio angle
    const count = activeSpinItem?.angles.length || 4;
    const step = 360 / count;
    setSpinDeg((curr) => Math.round(curr / step) * step);
  };

  return (
    <div className="vw-higz-suite">
      {/* ===================================================================
          SECTION A — EDITORIAL CAST LINEUP ("Worn in the Round")
         =================================================================== */}
      <section className="vw-cast-sec" id="valentine-cast" aria-label="Four Valentine Looks in the Round">
        <div className="vw-wrap vw-cast-grid">
          {/* Left Editorial Breakdown Card */}
          <div className="vw-cast-copy">
            <p className="vw-eyebrow vw-berry">Worn in the round · Hover or drag any look</p>
            <h2 className="vw-cast-title">
              Four looks,
              <br />
              <i>every angle.</i>
            </h2>

            {activeCast && (
              <div className="vw-cast-card">
                <div className="vw-cast-card-top">
                  <span className="vw-index-plate">{activeCast.indexLabel}</span>
                  <div>
                    <h3>{activeCast.name}</h3>
                    <small className="vw-cast-occasion">{activeCast.occasion}</small>
                  </div>
                  <div className="vw-cast-sum" suppressHydrationWarning>
                    <b>{formatMoney(castDiscountedTotal)}</b>
                    <small>
                      {castActiveTier ? (
                        <>
                          <s>{formatMoney(castSubtotal)}</s> · {castActiveTier.percent}% off
                        </>
                      ) : (
                        `for all ${activeCast.pieces.length}`
                      )}
                    </small>
                  </div>
                </div>

                <p className="vw-cast-note">{activeCast.note}</p>

                <ul className="vw-cast-list" key={activeCast.id}>
                  {activeCast.pieces.map((piece, idx) => (
                    <li key={piece.product.slug} style={{ "--row-i": idx } as CSSProperties}>
                      <Link href={localizedPath(`/products/${piece.product.slug}`, market)}>
                        <span className="vw-cast-li-thumb">
                          <img src={piece.image} alt="" loading="lazy" />
                        </span>
                        <b>{piece.product.name}</b>
                        <i>{piece.colorLabel}</i>
                        <em suppressHydrationWarning>{formatMoney(piece.product.price)}</em>
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="vw-cast-actions">
                  <button
                    type="button"
                    className="vw-btn vw-btn-ink"
                    onClick={() => handleWearCastLook(activeCast)}
                  >
                    <span>Wear This Look</span>
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M3 8h10M9 4l4 4-4 4" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="vw-btn vw-btn-outline-dark"
                    onClick={() =>
                      wardrobeSectionRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      })
                    }
                  >
                    Build Your Own
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Interactive 4-Look Architectural Stage */}
          <div className="vw-cast-stage">
            <div
              className="vw-cast-backdrop"
              aria-hidden="true"
              style={
                {
                  "--cast-idx": activeCastIdx,
                  "--cast-count": castLooks.length,
                  "--cast-field": activeCast?.fieldColor || "#5E0B18",
                  "--cast-glow": activeCast?.fieldGlow || "#A31B31",
                } as CSSProperties
              }
            />

            <div className="vw-cast-row" role="tablist" aria-label="Curated Valentine looks">
              {castLooks.map((look, idx) => {
                const isSelected = idx === activeCastIdx;
                const angles = look.heroItem.angles;
                const angleIdx = castAngleByIdx[idx] || 0;
                const angle = angles[angleIdx] || angles[0];

                return (
                  <div
                    key={look.id}
                    role="tab"
                    tabIndex={isSelected ? 0 : -1}
                    aria-selected={isSelected}
                    aria-label={`${look.name}, ${look.pieces.length} pieces. Drag horizontally to inspect all sides.`}
                    className={`vw-cast-fig${isSelected ? " is-on" : ""}`}
                    onClick={() => {
                      setActiveCastIdx(idx);
                      setFigureAngle(idx, angleIdx + 1, angles.length);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowRight") {
                        e.preventDefault();
                        setActiveCastIdx((idx + 1) % castLooks.length);
                      } else if (e.key === "ArrowLeft") {
                        e.preventDefault();
                        setActiveCastIdx((idx - 1 + castLooks.length) % castLooks.length);
                      }
                    }}
                    onPointerMove={(e) => {
                      if (e.pointerType !== "mouse" || angles.length < 2) return;
                      if (castDrag.current.active && castDrag.current.idx === idx) {
                        const dx = e.clientX - castDrag.current.startX;
                        const deltaSteps = Math.round(dx / 44);
                        setFigureAngle(idx, castDrag.current.baseAngle + deltaSteps, angles.length);
                        return;
                      }
                      // Smooth hover-scrub across figure width
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / rect.width));
                      const targetAngle = Math.floor(ratio * angles.length);
                      setFigureAngle(idx, targetAngle, angles.length);
                    }}
                    onPointerLeave={() => {
                      if (!castDrag.current.active) setFigureAngle(idx, 0, angles.length);
                    }}
                    onPointerDown={(e) => {
                      setActiveCastIdx(idx);
                      castDrag.current = {
                        idx,
                        startX: e.clientX,
                        baseAngle: angleIdx,
                        active: true,
                      };
                    }}
                    onPointerUp={() => {
                      castDrag.current.active = false;
                    }}
                  >
                    <div className="vw-cast-fig-frame">
                      <img
                        src={angle?.src || look.heroItem.image}
                        alt={`${look.heroItem.product.name} — ${angle?.label || "Front"}`}
                        draggable={false}
                      />
                      <span className="vw-cast-deg-pill" aria-hidden="true">
                        {String(angle?.deg ?? 0).padStart(3, "0")}° · {angle?.label || "Front"}
                      </span>
                    </div>
                    <span className="vw-cast-fig-tag">
                      <span className="vw-cast-fig-no">{look.indexLabel}</span>
                      <span>{look.name}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION B — DUAL-MODE INTERACTIVE WARDROBE CABINET ("Get Dressed")
         =================================================================== */}
      <section
        className="vw-wardrobe-sec"
        id="style-look"
        ref={wardrobeSectionRef}
        aria-label="Interactive Valentine Wardrobe Builder"
        style={
          {
            "--wd-field": fieldColor,
            "--wd-tint": fieldTint,
          } as CSSProperties
        }
      >
        <div className="vw-wardrobe-grid">
          {/* LEFT: 5 Interactive Draggable Shelves */}
          <div className="vw-cab-side">
            <div className="vw-cab-header">
              <div>
                <p className="vw-eyebrow vw-berry">
                  Interactive Wardrobe ·{" "}
                  {wardrobe.shelves.dress.length +
                    wardrobe.shelves.top.length +
                    wardrobe.shelves.bottom.length +
                    wardrobe.shelves.bag.length +
                    wardrobe.shelves.heel.length +
                    wardrobe.shelves.jewelry.length}
                  + real pieces in stock
                </p>
                <h2>
                  Style her <i>February 14</i> wardrobe
                </h2>
              </div>

              {/* Dual-Mode Toggle: Dress Look vs Separates Look */}
              <div className="vw-mode-tabs" role="tablist" aria-label="Choose outfit structure">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "dress"}
                  className={mode === "dress" ? "is-on" : ""}
                  onClick={() => switchMode("dress")}
                >
                  Dress Look
                  <small>Dress · Layer · Bag · Heels · Jewelry</small>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "separates"}
                  className={mode === "separates" ? "is-on" : ""}
                  onClick={() => switchMode("separates")}
                >
                  Separates Look
                  <small>Top · Skirt/Pants · Bag · Heels · Jewelry</small>
                </button>
              </div>
            </div>

            {/* Mood Presets Bar */}
            <div className="vw-preset-bar" role="group" aria-label="Curated Valentine presets">
              {modePresets.map((preset) => {
                const isOn = matchedPreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`vw-preset-chip${isOn ? " is-on" : ""}`}
                    aria-pressed={isOn}
                    onClick={() => applyPreset(preset)}
                  >
                    <i style={{ background: preset.fieldColor }} aria-hidden="true" />
                    <span>{preset.name}</span>
                  </button>
                );
              })}
              {!matchedPreset && (
                <span className="vw-preset-custom">Your Custom Mix</span>
              )}
            </div>

            {/* The 5 Draggable Wardrobe Shelves */}
            <div className="vw-cab">
              {activeShelfKeys.map((slotKey) => (
                <WardrobeShelfRow
                  key={`${mode}-${slotKey}`}
                  slotKey={slotKey}
                  items={wardrobe.shelves[slotKey]}
                  selectedSlug={slots[slotKey]}
                  disabled={mode === "dress" && slotKey === "layer" && !includeLayer}
                  optionalEnabled={slotKey === "layer" ? includeLayer : undefined}
                  onToggleOptional={
                    slotKey === "layer" ? () => setIncludeLayer((v) => !v) : undefined
                  }
                  onSelect={(slug) => handleSelectShelfItem(slotKey, slug)}
                  market={market}
                  formatMoney={formatMoney}
                  spinPulse={spinPulse}
                />
              ))}
            </div>
          </div>

          {/* RIGHT: Live Editorial Look Board + Size Pickers + Spend & Save */}
          <div className="vw-fit-side">
            <div className="vw-fit-wipe" key={wipeKey} aria-hidden="true" />
            <div className="vw-fit-inner">
              <div className="vw-fit-head">
                <div>
                  <p className="vw-eyebrow vw-gold">
                    {matchedPreset ? matchedPreset.name : "Your Custom Mix"} ·{" "}
                    {activeOutfitEntries.length} pieces
                  </p>
                  <h3>Your Valentine Look</h3>
                </div>
                <button
                  type="button"
                  className="vw-remix-btn"
                  onClick={handleRemix}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 7h3.5c5 0 5 10 10 10H21M3 17h3.5c1.6 0 2.7-1 3.6-2.4M13.9 9.4C14.8 8 15.9 7 17.5 7H21M18 4l3 3-3 3M18 14l3 3-3 3" />
                  </svg>
                  <span>Remix</span>
                </button>
              </div>

              {/* Composed Live Editorial Board */}
              <div className={`vw-board-grid mode-${mode} count-${activeOutfitEntries.length}`}>
                {activeOutfitEntries.map(({ slotKey, item }, idx) => (
                  <Link
                    key={`${slotKey}-${item.product.slug}`}
                    href={localizedPath(`/products/${item.product.slug}`, market)}
                    className={`vw-board-card slot-${slotKey}${landedSlot === slotKey ? " is-landing" : ""}`}
                    style={{ "--board-i": idx } as CSSProperties}
                  >
                    <span className="vw-board-slot-lbl">{SHELF_META[slotKey].short}</span>
                    <div className="vw-board-img">
                      <img src={item.image} alt={item.product.name} />
                    </div>
                    <div className="vw-board-meta">
                      <b>{item.product.name}</b>
                      <span suppressHydrationWarning>
                        {formatMoney(safePrice(item, selectedSizes[item.product.slug]))}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Per-Piece Size Controls */}
              <div className="vw-board-sizes" aria-label="Choose sizes for your selected pieces">
                {activeOutfitEntries.map(({ slotKey, item }) => {
                  const sizes = availableSizesFor(item);
                  const current = selectedSizes[item.product.slug] || item.defaultSize;
                  return (
                    <div key={`sz-${item.product.slug}`} className="vw-board-size-row">
                      <span className="vw-bs-slot">{SHELF_META[slotKey].short}</span>
                      <span className="vw-bs-name">{item.product.name}</span>
                      {sizes.length > 1 ? (
                        <select
                          aria-label={`Select size for ${item.product.name}`}
                          value={current}
                          onChange={(e) =>
                            setSelectedSizes((prev) => ({
                              ...prev,
                              [item.product.slug]: e.target.value,
                            }))
                          }
                        >
                          {sizes.map((sz) => {
                            const out =
                              stockForSize(
                                { slug: item.product.slug, stock: item.product.stock },
                                sz,
                              ) === 0;
                            return (
                              <option key={sz} value={sz} disabled={out}>
                                {out ? `${sz} (Sold Out)` : sz}
                              </option>
                            );
                          })}
                        </select>
                      ) : (
                        <span className="vw-bs-one">{sizes[0]}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Live Spend & Save Progress + Bag Complete Look */}
              <div className="vw-fit-checkout">
                <div className="vw-fit-total-row">
                  <div>
                    <b suppressHydrationWarning>{formatMoney(outfitDiscounted)}</b>
                    {currentTier && (
                      <s suppressHydrationWarning>{formatMoney(outfitSubtotal)}</s>
                    )}
                  </div>
                  <small>
                    {currentTier
                      ? `${currentTier.percent}% Spend & Save unlocked`
                      : `for all ${activeOutfitEntries.length} pieces`}
                  </small>
                </div>

                <div className="vw-fit-meter">
                  <div className="vw-fit-meter-bar">
                    <i
                      style={{
                        width: `${Math.min(100, (outfitSubtotal / topTier.threshold) * 100)}%`,
                      }}
                    />
                  </div>
                  <div className="vw-fit-meter-ticks">
                    {reward.tiers.map((tier) => (
                      <span key={tier.threshold} className={outfitSubtotal >= tier.threshold ? "hit" : ""}>
                        ${tier.threshold}·{tier.percent}%
                      </span>
                    ))}
                  </div>
                  <p className="vw-fit-meter-note" suppressHydrationWarning>
                    {nextTier ? (
                      <>
                        Add <b>{formatMoney(nextTier.threshold - outfitSubtotal)}</b> more to unlock{" "}
                        <b>{nextTier.percent}% off</b> automatically at checkout.
                      </>
                    ) : (
                      <>
                        Maximum <b>{topTier.percent}% Spend &amp; Save</b> applied automatically.
                      </>
                    )}
                  </p>
                </div>

                <div className="vw-fit-cta-row">
                  <button
                    type="button"
                    className="vw-btn vw-btn-glow vw-grow"
                    onClick={bagCompleteOutfit}
                  >
                    Bag All {activeOutfitEntries.length} Pieces
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          SECTION C — 360° / ALL-ANGLES STUDIO INSPECTOR ("See All Sides")
         =================================================================== */}
      {activeSpinItem && (
        <section
          className="vw-turn-sec"
          id="valentine-360"
          aria-label="Inspect Valentine pieces from every angle"
          style={{ "--turn-field": activeSpinItem.accentField } as CSSProperties}
        >
          <div className="vw-wrap vw-turn-grid">
            <div className="vw-turn-copy">
              <p className="vw-eyebrow vw-gold">Studio Turnaround · All Angles</p>
              <h2>
                See every
                <br />
                <i>side.</i>
              </h2>
              <p className="vw-turn-lead">
                Drag across the studio stage to rotate {spinIcons.length} Valentine icons through
                every photographed angle — including handbag interiors before you buy.
              </p>

              {/* Active Piece Metadata + Real Size Picker + Purchase CTAs */}
              <div className="vw-turn-buy-box">
                <div className="vw-turn-now-meta">
                  <span className="vw-turn-cat">{activeSpinItem.product.category}</span>
                  <h3>{activeSpinItem.product.name}</h3>
                  <p suppressHydrationWarning>
                    <b>{formatMoney(safePrice(activeSpinItem, activeSpinSize))}</b> ·{" "}
                    {activeSpinItem.colorLabel}
                  </p>
                </div>

                {availableSizesFor(activeSpinItem).length > 1 && (
                  <div className="vw-turn-sizes" role="group" aria-label="Choose size">
                    {availableSizesFor(activeSpinItem).map((sz) => {
                      const out =
                        stockForSize(
                          { slug: activeSpinItem.product.slug, stock: activeSpinItem.product.stock },
                          sz,
                        ) === 0;
                      const isOn = activeSpinSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          disabled={out}
                          className={`vw-turn-size-btn${isOn ? " is-on" : ""}`}
                          aria-pressed={isOn}
                          onClick={() => setSpinSize(sz)}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="vw-turn-ctas">
                  <button
                    type="button"
                    className="vw-btn vw-btn-glow"
                    onClick={() => {
                      addItem(activeSpinItem.product, {
                        size: activeSpinSize,
                        color: activeSpinItem.colorLabel,
                        quantity: 1,
                      });
                      showToast(`Added ${activeSpinItem.product.name} (${activeSpinSize}) to bag`);
                      openCart();
                    }}
                  >
                    Add to Bag
                  </button>
                  <Link
                    className="vw-btn vw-btn-line"
                    href={localizedPath(`/products/${activeSpinItem.product.slug}`, market)}
                  >
                    View Full Details
                  </Link>
                </div>
              </div>
            </div>

            {/* Interactive Draggable Turnaround Plate */}
            <div className="vw-turn-stage-wrap">
              <div
                className={`vw-turn-stage${spinUsed ? " is-used" : ""}`}
                tabIndex={0}
                role="application"
                aria-label={`Interactive angle view of ${activeSpinItem.product.name}. Drag horizontally or use arrow keys to turn.`}
                onPointerDown={onSpinPointerDown}
                onPointerMove={onSpinPointerMove}
                onPointerUp={onSpinPointerUp}
                onPointerCancel={onSpinPointerUp}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") {
                    e.preventDefault();
                    setShowInside(false);
                    setSpinUsed(true);
                    setSpinDeg((d) => d + 90);
                  } else if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    setShowInside(false);
                    setSpinUsed(true);
                    setSpinDeg((d) => d - 90);
                  }
                }}
              >
                <span className="vw-turn-deg">
                  {showInside
                    ? "INSIDE VIEW"
                    : `${String(Math.round(normalizedDeg)).padStart(3, "0")}° · ${activeSpinAngle?.label || "Front"}`}
                </span>

                <div className="vw-turn-media">
                  {activeSpinAngle && (
                    <img
                      src={activeSpinAngle.src}
                      alt={`${activeSpinItem.product.name} — ${activeSpinAngle.label}`}
                      draggable={false}
                    />
                  )}
                </div>

                {!spinUsed && (
                  <div className="vw-turn-hint" aria-hidden="true">
                    <span>↔ Drag to inspect angles</span>
                  </div>
                )}

                {/* Precision Degree Ruler */}
                <div className="vw-turn-ruler" aria-hidden="true">
                  <b
                    style={{
                      transform: `translate3d(${(-(normalizedDeg / 360) * 1440) % 12}px, 0, 0)`,
                    }}
                  />
                  <i />
                </div>
              </div>

              {/* Quick Angle Pills + Dedicated Interior Peek for Handbags */}
              <div className="vw-turn-angle-bar">
                {activeSpinItem.angles.map((ang) => {
                  const isOn = !showInside && activeSpinAngle?.key === ang.key;
                  return (
                    <button
                      key={ang.key}
                      type="button"
                      className={isOn ? "is-on" : ""}
                      aria-pressed={isOn}
                      onClick={() => {
                        setShowInside(false);
                        setSpinUsed(true);
                        setSpinDeg(ang.deg);
                      }}
                    >
                      {ang.label} · {ang.deg}°
                    </button>
                  );
                })}
                {activeSpinItem.insideAngle && (
                  <button
                    type="button"
                    className={`is-inside${showInside ? " is-on" : ""}`}
                    aria-pressed={showInside}
                    onClick={() => {
                      setSpinUsed(true);
                      setShowInside(true);
                    }}
                  >
                    ✦ Inside Bag
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Bottom 8-Piece Thumbnail Selector Rail */}
          <div className="vw-wrap vw-turn-picks-wrap">
            <div className="vw-turn-picks" role="tablist" aria-label="Select piece to inspect">
              {spinIcons.map((item, idx) => {
                const isOn = idx === spinIdx;
                return (
                  <button
                    key={item.product.slug}
                    type="button"
                    role="tab"
                    aria-selected={isOn}
                    className={`vw-turn-pick${isOn ? " is-on" : ""}`}
                    onClick={() => selectSpinItem(idx)}
                  >
                    <span className="vw-turn-pick-img">
                      <img src={item.image} alt="" loading="lazy" />
                    </span>
                    <span className="vw-turn-pick-txt">
                      <b>{item.product.name}</b>
                      <small>{item.insideAngle ? "4 sides + inside" : `${item.angles.length} angles`}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Non-blocking Atelier Toast */}
      <div className={`vw-toast${toast ? " is-shown" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
