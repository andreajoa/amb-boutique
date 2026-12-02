"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type HeroModel = { video: string; poster: string; label: string; alt: string; href: string; center?: boolean };

/**
 * Topo do layout de fim de ano: três modelos em vídeo (loop sem emenda, sem som) com varal de luzinhas e brilho por cima.
 * Celular: muted + playsInline + autoplay tocam sozinhos no iPhone e no Android; se o modo economia bloquear,
 * o primeiro toque na página inicia os vídeos. Fora da tela, vídeo e animação pausam para poupar bateria.
 */
export function HolidayHero({ models }: { models: HeroModel[] }) {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
    for (const video of videoRefs.current) {
      if (!video) continue;
      if (paused) video.pause();
      else void video.play().catch(() => undefined);
    }
  }, [paused]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) queueMicrotask(() => setPaused(true));
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!hero || !canvas || !ctx) return;

    const videos = videoRefs.current.filter((video): video is HTMLVideoElement => Boolean(video));
    // O iOS só deixa tocar sozinho com o vídeo mudo; o React não garante o atributo "muted" no HTML do servidor.
    videos.forEach((video) => { video.muted = true; video.defaultMuted = true; video.setAttribute("muted", ""); video.setAttribute("playsinline", ""); });
    const tryPlay = () => { if (!pausedRef.current) videos.forEach((video) => void video.play().catch(() => undefined)); };
    // Desencontra os loops para as três não se mexerem em sincronia.
    videos.forEach((video, index) => {
      const offset = () => { try { if (video.duration) video.currentTime = (index * 2.3) % video.duration; } catch { /* Safari antigo */ } };
      if (video.readyState >= 1) offset(); else video.addEventListener("loadedmetadata", offset, { once: true });
    });
    const onFirstTouch = () => tryPlay();
    window.addEventListener("touchstart", onFirstTouch, { once: true, passive: true });
    window.addEventListener("pointerdown", onFirstTouch, { once: true, passive: true });

    let width = 0, height = 0, visible = true, raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type Bulb = { x: number; y: number; phase: number; speed: number };
    type Flake = { x: number; y: number; r: number; vy: number; phase: number; alpha: number };
    let bulbs: Bulb[] = [], flakes: Flake[] = [];
    const swagsFor = (w: number) => Math.max(2, Math.round(w / 420));
    const sag = () => (width < 600 ? 30 : 46);

    const build = () => {
      width = hero.clientWidth; height = hero.clientHeight;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const swags = swagsFor(width), swagWidth = width / swags;
      bulbs = [];
      for (let s = 0; s < swags; s++) {
        const count = Math.round(swagWidth / (width < 600 ? 30 : 34));
        for (let i = 1; i < count; i++) { const t = i / count; bulbs.push({ x: s * swagWidth + t * swagWidth, y: 10 + Math.sin(Math.PI * t) * sag(), phase: Math.random() * 6.28, speed: .8 + Math.random() * 1.4 }); }
      }
      const total = Math.min(260, Math.round((width * height) / 9000));
      flakes = Array.from({ length: total }, () => ({ x: Math.random() * width, y: Math.random() * height, r: .5 + Math.random() * 1.8, vy: .15 + Math.random() * .45, phase: Math.random() * 6.28, alpha: .25 + Math.random() * .6 }));
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const swags = swagsFor(width), swagWidth = width / swags;
      ctx.strokeStyle = "rgba(228,201,143,.35)"; ctx.lineWidth = 1;
      for (let s = 0; s < swags; s++) {
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) { const t = i / 40, x = s * swagWidth + t * swagWidth, y = 6 + Math.sin(Math.PI * t) * sag(); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
      }
      const still = pausedRef.current;
      for (const bulb of bulbs) {
        const a = still ? .85 : .55 + .45 * Math.sin((time / 1000) * bulb.speed + bulb.phase);
        const glow = ctx.createRadialGradient(bulb.x, bulb.y + 5, 0, bulb.x, bulb.y + 5, 16);
        glow.addColorStop(0, `rgba(255,232,178,${.9 * a})`); glow.addColorStop(.25, `rgba(246,206,130,${.45 * a})`); glow.addColorStop(1, "rgba(246,206,130,0)");
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(bulb.x, bulb.y + 5, 16, 0, 6.28); ctx.fill();
        ctx.fillStyle = `rgba(255,244,214,${a})`; ctx.beginPath(); ctx.arc(bulb.x, bulb.y + 5, 2.4, 0, 6.28); ctx.fill();
      }
      for (const flake of flakes) {
        if (!still) { flake.y += flake.vy; flake.x += Math.sin(time / 1600 + flake.phase) * .18; if (flake.y > height + 4) { flake.y = -4; flake.x = Math.random() * width; } }
        const alpha = still ? flake.alpha : flake.alpha * (.6 + .4 * Math.sin(time / 700 + flake.phase));
        ctx.fillStyle = `rgba(240,214,160,${alpha})`; ctx.beginPath(); ctx.arc(flake.x, flake.y, flake.r, 0, 6.28); ctx.fill();
      }
    };

    const loop = (time: number) => { if (visible) draw(time); raf = requestAnimationFrame(loop); };
    build(); draw(0); raf = requestAnimationFrame(loop);

    const resize = new ResizeObserver(() => { build(); draw(performance.now()); });
    resize.observe(hero);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) tryPlay(); else videos.forEach((video) => video.pause());
    }, { threshold: .05 });
    io.observe(hero);
    const onVisibility = () => { if (document.visibilityState === "visible" && visible) tryPlay(); };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf); resize.disconnect(); io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("touchstart", onFirstTouch);
      window.removeEventListener("pointerdown", onFirstTouch);
    };
  }, []);

  return <section className="hw-hero" ref={heroRef} aria-label="The Holiday Edit">
    <canvas ref={canvasRef} className="hw-lights" aria-hidden="true" />
    <div className="hw-wrap hw-hero-grid">
      <div className="hw-hero-copy">
        <p className="hw-eyebrow">The Holiday Edit · 2026</p>
        <h1>Dressed for <i>every</i> invitation</h1>
        <p>Emerald velvet for Christmas Eve, burgundy for Christmas Day and sequins for the last night of the year.</p>
        <div className="hw-ctas">
          <Link className="hw-btn hw-btn-glow" href="/holiday">Shop the Holiday Edit</Link>
          <Link className="hw-btn hw-btn-line" href="/gift-cards">Send an e-gift card</Link>
        </div>
      </div>
      <div className="hw-stage">
        {models.map((model, index) => <figure className={`hw-model${model.center ? " hw-center" : ""}`} key={model.video}>
          <video
            ref={(node) => { videoRefs.current[index] = node; }}
            src={model.video}
            poster={model.poster}
            muted
            loop
            playsInline
            autoPlay
            preload={index === 1 ? "auto" : "metadata"}
            disablePictureInPicture
            disableRemotePlayback
            controls={false}
            aria-label={model.alt}
            // atributos legados para WebViews antigos (Instagram/Facebook no iOS)
            webkit-playsinline="true"
            x5-playsinline="true"
          />
          <figcaption><Link href={model.href}>{model.label}</Link></figcaption>
        </figure>)}
      </div>
    </div>
    <button className="hw-pause" type="button" aria-pressed={paused} onClick={() => setPaused((value) => !value)}>{paused ? "Play" : "Pause"}</button>
  </section>;
}
