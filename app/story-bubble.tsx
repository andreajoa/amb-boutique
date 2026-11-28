"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import editorialFourLooks from "../imports/editorial-four-looks.json";
import { isSocialInApp } from "./social-in-app";

type Look = { slug: string; name: string; image: string; eyebrow: string };

const looks: Look[] = editorialFourLooks.looks.map(({ slug, name, image, eyebrow }) => ({ slug, name, image, eyebrow }));
const hiddenKey = "amb-story-bubble-hidden-v1";
const slideMs = 4500;

function track(event: string, params: Record<string, string> = {}) {
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  gtag?.("event", event, { source: "story-bubble", ...params });
}

/**
 * Floating story bubble pinned to the top of the page for Instagram/Facebook in-app
 * visitors, so it shows inside Instagram's minimised browser bar. It cycles the four
 * newest human-model looks (imports/editorial-four-looks.json, rebuilt on every
 * prebuild) and opens a full-screen story with a "Shop the look" link per look.
 */
export function StoryBubble() {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState(false);
  const [frame, setFrame] = useState(0);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const blockedRoute = !pathname || /^\/(cart|checkout|account|dashboard|crm|recover-cart)/.test(pathname);

  useEffect(() => {
    if (!looks.length) return;
    let hidden = false;
    try { hidden = window.sessionStorage.getItem(hiddenKey) === "1"; } catch { /* storage blocked */ }
    if (hidden || !isSocialInApp()) return;
    // Let the page paint first, then pop the bubble in.
    const id = window.setTimeout(() => setEnabled(true), 700);
    return () => window.clearTimeout(id);
  }, []);

  // Cross-fade the bubble thumbnail through the looks.
  useEffect(() => {
    if (!enabled || open) return;
    const id = window.setInterval(() => setFrame((current) => (current + 1) % looks.length), 2600);
    return () => window.clearInterval(id);
  }, [enabled, open]);

  const closeStory = useCallback(() => {
    setOpen(false);
    document.documentElement.removeAttribute("data-amb-story");
  }, []);

  const next = useCallback(() => {
    setIndex((current) => {
      if (current + 1 >= looks.length) { closeStory(); return 0; }
      return current + 1;
    });
  }, [closeStory]);

  // Auto-advance the open story.
  useEffect(() => {
    if (!open || paused) return;
    const id = window.setTimeout(next, slideMs);
    return () => window.clearTimeout(id);
  }, [index, next, open, paused]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeStory();
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") setIndex((current) => Math.max(0, current - 1));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeStory, next, open]);

  if (!enabled || blockedRoute) return null;

  const openStory = () => {
    setIndex(0);
    setPaused(false);
    setOpen(true);
    document.documentElement.setAttribute("data-amb-story", "open");
    track("story_bubble_open");
  };
  const hideBubble = () => {
    try { window.sessionStorage.setItem(hiddenKey, "1"); } catch { /* storage blocked */ }
    setEnabled(false);
    track("story_bubble_hide");
  };
  const look = looks[index];

  return <>
    {!open && <div className="story-bubble">
      <button type="button" className="story-bubble-face" onClick={openStory} aria-label="Watch the newest AMB looks">
        {looks.map((item, i) => <img key={item.slug} src={item.image} alt="" className={i === frame ? "is-active" : undefined} loading={i === 0 ? "eager" : "lazy"} decoding="async"/>)}
      </button>
      <button type="button" className="story-bubble-hide" onClick={hideBubble} aria-label="Hide the looks bubble">×</button>
    </div>}
    {open && look && <div className="story-viewer" role="dialog" aria-modal="true" aria-label="Newest AMB looks">
      <div className="story-progress" aria-hidden="true">
        {looks.map((item, i) => <span key={item.slug} className={i < index ? "done" : i === index ? (paused ? "active paused" : "active") : undefined} style={{ animationDuration: `${slideMs}ms` }}/>)}
      </div>
      <div className="story-top">
        <span className="story-brand"><img src={looks[0].image} alt=""/>ambboutique</span>
        <button type="button" ref={closeRef} onClick={closeStory} aria-label="Close looks">×</button>
      </div>
      <img key={look.slug} className="story-image" src={look.image} alt={look.name}/>
      <button type="button" className="story-tap story-tap-prev" aria-label="Previous look"
        onClick={() => setIndex((current) => Math.max(0, current - 1))}/>
      <button type="button" className="story-tap story-tap-next" aria-label="Next look" onClick={next}
        onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}/>
      <div className="story-caption">
        <small>{look.eyebrow}</small>
        <strong>{look.name}</strong>
        <Link href={`/products/${look.slug}`} onClick={() => { track("story_bubble_shop", { item_id: look.slug }); closeStory(); }}>Shop the look</Link>
      </div>
    </div>}
  </>;
}
