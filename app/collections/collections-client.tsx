"use client";

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Footer, Header, ProductCard, type ProductCardProduct } from "../components";
import type { Product } from "../data";
import { useStore } from "../store-provider";
import { NewsletterForm } from "../newsletter-form";
import { CollectionHero, HolidayCollectionBand } from "../holiday-window/holiday-collection-hero";
import { useValentineWindow } from "../valentine-window/valentine-context";
import { ValentineCollectionExplore } from "../valentine-window/valentine-menu";

export type CollectionProduct = ProductCardProduct & {
  category: Product["category"];
  subcategory?: string;
  available: boolean;
  arrivalRank?: number;
  newArrival?: boolean;
};

const PAGE_SIZE = 24;
const categories = [
  { value: "All", label: "Everything" },
  { value: "Dresses", label: "Dresses" },
  { value: "Tops", label: "Tops" },
  { value: "Sets", label: "Matching Sets" },
  { value: "Playsuits", label: "Playsuits" },
  { value: "Skirts", label: "Skirts" },
  { value: "Pants", label: "Pants" },
  { value: "Shorts", label: "Shorts" },
  { value: "Knitwear", label: "Knitwear" },
  { value: "Bags", label: "Bags" },
  { value: "Shoes", label: "Shoes" },
  { value: "Heels", label: "Heels" },
  { value: "Accessories", label: "Accessories" },
] as const;

type CollectionSort = "featured" | "newest" | "low" | "high" | "name";

export function CollectionsClient({ products, initialNewOnly = false, initialSort = "featured", title = "Shop All", eyebrow = "THE AMB EDIT", subtitle = "Easy silhouettes, polished layers and finishing touches curated for modern life.", notice, signup = false, hideCategoryTabs = false, seoFooter }: {
  products: CollectionProduct[];
  initialNewOnly?: boolean;
  initialSort?: CollectionSort;
  title?: string;
  eyebrow?: string;
  subtitle?: string;
  notice?: string;
  signup?: boolean;
  hideCategoryTabs?: boolean;
  seoFooter?: ReactNode;
}) {
  const highestPrice = useMemo(() => Math.max(0, Math.ceil(Math.max(...products.map((product) => product.price), 0) / 10) * 10), [products]);
  const [category, setCategory] = useState<string>("All");
  const [sort, setSort] = useState<CollectionSort>(initialSort);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [usOnly, setUsOnly] = useState(false);
  const [newOnly, setNewOnly] = useState(initialNewOnly);
  const [saleOnly, setSaleOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(highestPrice);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const gridRef = useRef<HTMLDivElement>(null);
  const previousPositions = useRef(new Map<string, DOMRect>());
  const { formatMoney, market, isProductUsWarehouse } = useStore();
  const valentineWindow = useValentineWindow();

  const usProductCount = useMemo(
    () => products.filter((product) => isProductUsWarehouse(product.slug)).length,
    [isProductUsWarehouse, products],
  );

  const filtered = useMemo(() => {
    const selected = products.filter((product) => {
      const matchesCategory = category === "All"
        || (category === "Heels" ? product.category === "Shoes" && product.subcategory === "Heels" : product.category === category);
      const matchesStock = !inStockOnly || product.available;
      const matchesUs = !usOnly || isProductUsWarehouse(product.slug);
      const matchesNew = !newOnly || (product.newArrival ?? /^(new|just in)$/i.test(product.badge || ""));
      const matchesSale = !saleOnly || Boolean(product.compareAt && product.compareAt > product.price);
      return (!product.shipsToUsOnly || market === "US") && matchesCategory && matchesStock && matchesUs && matchesNew && matchesSale && product.price <= maxPrice;
    });
    if (sort === "newest") selected.sort((a, b) => (b.arrivalRank ?? 0) - (a.arrivalRank ?? 0));
    if (sort === "low") selected.sort((a, b) => a.price - b.price);
    if (sort === "high") selected.sort((a, b) => b.price - a.price);
    if (sort === "name") selected.sort((a, b) => a.name.localeCompare(b.name));
    return selected;
  }, [category, inStockOnly, isProductUsWarehouse, market, maxPrice, newOnly, products, saleOnly, sort, usOnly]);

  const visibleProducts = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const activeFilterCount = Number(inStockOnly) + Number(usOnly) + Number(newOnly && !initialNewOnly) + Number(saleOnly) + Number(maxPrice < highestPrice);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const currentPositions = new Map<string, DOMRect>();
    grid.querySelectorAll<HTMLElement>("[data-product-slug]").forEach((card) => {
      const slug = card.dataset.productSlug;
      if (!slug) return;
      const current = card.getBoundingClientRect();
      currentPositions.set(slug, current);
      const previous = previousPositions.current.get(slug);
      if (!previous || reduceMotion) return;
      const x = previous.left - current.left;
      const y = previous.top - current.top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
      card.animate(
        [{ transform: `translate(${x}px, ${y}px)`, opacity: 0.72 }, { transform: "translate(0, 0)", opacity: 1 }],
        { duration: 420, easing: "cubic-bezier(.2,.7,.2,1)" },
      );
    });
    previousPositions.current = currentPositions;
  }, [visibleProducts]);

  const selectCategory = (value: string) => {
    setCategory(value);
    setVisibleCount(PAGE_SIZE);
  };

  const clearFilters = () => {
    setCategory("All");
    setInStockOnly(false);
    setUsOnly(false);
    setNewOnly(initialNewOnly);
    setSaleOnly(false);
    setMaxPrice(highestPrice);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <main>
      <Header />
      <CollectionHero eyebrow={eyebrow} title={title} subtitle={subtitle} />
      {notice && <p className="collection-notice shell" role="note">{notice}</p>}
      {signup && <section className="collection-signup shell" aria-label="Black Friday early access"><p>Early access on November 19: join the list and we email your code.</p><NewsletterForm /></section>}
      {!hideCategoryTabs && (
        <nav className="collection-tabs" aria-label="Product categories">
          {categories.map((item) => <button type="button" key={item.value} className={category === item.value ? "active" : ""} aria-pressed={category === item.value} onClick={() => selectCategory(item.value)} data-track={`collection-category:${item.value}`}>{item.label}</button>)}
        </nav>
      )}

      <section className="collection-shell shell">
        <div className="collection-toolbar">
          <p aria-live="polite"><strong>{filtered.length}</strong> {filtered.length === 1 ? "piece" : "pieces"}</p>
          <div>
            {market === "US" && usProductCount > 0 && (
              <button
                type="button"
                className={`us-filter-button${usOnly ? " active" : ""}`}
                aria-pressed={usOnly}
                onClick={() => { setUsOnly((prev) => !prev); setVisibleCount(PAGE_SIZE); }}
                data-track="collection-us-shipping-toggle"
              >
                Ships from U.S. ({usProductCount})
              </button>
            )}
            <button type="button" className={`filter-button${activeFilterCount ? " active" : ""}`} onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} aria-controls="collection-filters" data-track="collection-filter-toggle">Filter{activeFilterCount ? ` (${activeFilterCount})` : ""} <span aria-hidden="true">☷</span></button>
            <label className="sort-select"><span className="sr-only">Sort products</span><select value={sort} onChange={(event) => { setSort(event.target.value as CollectionSort); setVisibleCount(PAGE_SIZE); }} data-track="collection-sort"><option value="featured">Sort by: Featured</option><option value="newest">Newest arrivals</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option><option value="name">Name: A–Z</option></select></label>
          </div>
        </div>

        {filtersOpen && <div className="filter-panel" id="collection-filters">{!hideCategoryTabs && <div><strong>Category</strong>{categories.map((item) => <label key={item.value}><input type="radio" name="category" checked={category === item.value} onChange={() => selectCategory(item.value)}/>{item.label}</label>)}</div>}<div><strong>Availability</strong><label><input type="checkbox" checked={inStockOnly} onChange={(event) => { setInStockOnly(event.target.checked); setVisibleCount(PAGE_SIZE); }}/> In stock</label>{market === "US" && <label><input type="checkbox" checked={usOnly} onChange={(event) => { setUsOnly(event.target.checked); setVisibleCount(PAGE_SIZE); }}/> Ships from U.S.{usProductCount > 0 ? ` (${usProductCount})` : ""}</label>}<label><input type="checkbox" disabled={initialNewOnly} checked={newOnly} onChange={(event) => { setNewOnly(event.target.checked); setVisibleCount(PAGE_SIZE); }}/> New arrivals</label><label><input type="checkbox" checked={saleOnly} onChange={(event) => { setSaleOnly(event.target.checked); setVisibleCount(PAGE_SIZE); }}/> On sale</label></div><div><strong>Price</strong><span>Up to {formatMoney(maxPrice)}</span><input aria-label="Maximum price" type="range" min="0" max={highestPrice} step="5" value={maxPrice} onChange={(event) => { setMaxPrice(Number(event.target.value)); setVisibleCount(PAGE_SIZE); }}/><span className="filter-price-limit">Maximum {formatMoney(highestPrice)}</span></div><button type="button" onClick={clearFilters}>Clear filters</button></div>}

        {visibleProducts.length ? <div className="product-grid filterable-grid" ref={gridRef}>{visibleProducts.map((product) => <ProductCard key={product.slug} product={product} />)}</div> : <div className="collection-empty" role="status"><h2>No pieces match these filters.</h2><p>Clear the filters to return to the complete AMB edit.</p><button type="button" className="button dark" onClick={clearFilters}>Clear filters</button></div>}
        <p className="results-count">Showing {visibleProducts.length} of {filtered.length} matching pieces.</p>
        {visibleProducts.length < filtered.length && <button type="button" className="load-more-button" onClick={() => setVisibleCount((count) => Math.min(count + PAGE_SIZE, filtered.length))} data-track="collection-load-more">Load more</button>}
      <HolidayCollectionBand />
      </section>

      {valentineWindow ? (
        <ValentineCollectionExplore />
      ) : (
        <section className="collection-explore shell" data-reveal><p>SHOP BY MOOD</p><h2>Explore the Collections</h2><div><Link href="/collections/tops-blouses" className="category-one q2"><span>Tops & Blouses<small>Everyday, elevated</small></span></Link><Link href="/collections/dresses" className="category-one q1"><span>Dresses<small>Made for the moment</small></span></Link><Link href="/collections/heels" className="category-one q3"><span>Heels<small>The finishing touch</small></span></Link></div></section>
      )}
      {seoFooter}
      <Footer />
    </main>
  );
}
