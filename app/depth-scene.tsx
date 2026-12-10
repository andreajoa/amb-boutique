"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useStore } from "./store-provider";
import "./depth-scene.css";

/*
  Cena em camadas no scroll (técnica "layered depth"):
  fundo → luzinhas que acendem → palavra gigante ATRÁS da modelo → modelo recortada → brilhos na frente.
  A modelo é a FOTO REAL do produto recortada (pixels da peça intactos); cada cor é a foto real daquela cor.
  Rolar troca a cor do vestido; os botões de cor fazem o mesmo. Texto todo em HTML (SEO/GEO).
  prefers-reduced-motion: sem rolagem longa nem parallax; as cores trocam só pelos botões.
*/

export type DepthColorway = {
  key: string;
  label: string;
  swatch: string;
  glow: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  alt: string;
  href: string;
  name: string;
  price: number;
};

type Props = {
  word: string;
  eyebrow: string;
  title: string;
  titleAccent: string;
  copy: string;
  colorways: DepthColorway[];
};

const BULBS = 18;

export function DepthScene({ word, eyebrow, title, titleAccent, copy, colorways }: Props) {
  const { formatMoney } = useStore();
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<Array<HTMLDivElement | null>>([]);
  const [active, setActive] = useState(0);
  const [still, setStill] = useState(false);
  const count = colorways.length;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  // Rolagem → progresso 0..1 em --p; cada camada lê --p no CSS. Opacidade de cada cor calculada aqui.
  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage || still) return;
    let frame = 0;
    let visible = false;
    const update = () => {
      frame = 0;
      const rect = root.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, -rect.top / travel));
      stage.style.setProperty("--p", p.toFixed(4));
      const pos = p * (count - 1);
      layersRef.current.forEach((layer, index) => {
        if (!layer) return;
        const distance = Math.abs(pos - index);
        // cada cor fica firme em torno do seu ponto e cruza com a próxima no meio do caminho
        const opacity = Math.min(1, Math.max(0, 1.9 - distance * 2.6));
        layer.style.opacity = opacity.toFixed(3);
        layer.style.filter = opacity < 1 ? `blur(${((1 - opacity) * 6).toFixed(2)}px)` : "";
      });
      const next = Math.round(pos);
      setActive((current) => (current === next ? current : next));
    };
    const request = () => { if (visible && !frame) frame = window.requestAnimationFrame(update); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); }, { rootMargin: "20% 0px" });
    observer.observe(root);
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [count, still]);

  // Mouse (só desktop): cada camada desloca numa profundidade diferente.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || still || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let mx = 0;
    let my = 0;
    const apply = () => { frame = 0; stage.style.setProperty("--mx", mx.toFixed(3)); stage.style.setProperty("--my", my.toFixed(3)); };
    const move = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      mx = (event.clientX - rect.left) / rect.width - 0.5;
      my = (event.clientY - rect.top) / rect.height - 0.5;
      if (!frame) frame = window.requestAnimationFrame(apply);
    };
    const leave = () => { mx = 0; my = 0; if (!frame) frame = window.requestAnimationFrame(apply); };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    return () => { stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerleave", leave); if (frame) window.cancelAnimationFrame(frame); };
  }, [still]);

  // Sem animação: a cor só troca pelos botões.
  useEffect(() => {
    if (!still) return;
    layersRef.current.forEach((layer, index) => { if (layer) { layer.style.opacity = index === active ? "1" : "0"; layer.style.filter = ""; } });
    stageRef.current?.style.setProperty("--p", "1");
  }, [still, active]);

  const choose = useCallback((index: number) => {
    const root = rootRef.current;
    if (still || !root) { setActive(index); return; }
    const rect = root.getBoundingClientRect();
    const travel = Math.max(1, rect.height - window.innerHeight);
    const top = window.scrollY + rect.top + (travel * index) / Math.max(1, count - 1);
    window.scrollTo({ top, behavior: "smooth" });
  }, [count, still]);

  const current = colorways[active] || colorways[0];
  const bulbs = Array.from({ length: BULBS }, (_, i) => i);

  return <section
    ref={rootRef}
    className={`ds${still ? " ds-still" : ""}`}
    style={{ "--ds-steps": count } as CSSProperties}
    aria-label={`${title} ${titleAccent}`}
  >
    <div ref={stageRef} className="ds-stage" style={{ "--p": 0, "--mx": 0, "--my": 0, "--ds-glow": current.glow } as CSSProperties}>
      {/* 1 · fundo: fim de tarde cremoso → noite */}
      <div className="ds-sky" aria-hidden="true"><span className="ds-sky-night" /><span className="ds-sky-glow" /></div>

      {/* 2 · luzinhas que acendem uma a uma com a rolagem */}
      <div className="ds-lights" aria-hidden="true">
        <svg viewBox="0 0 1000 120" preserveAspectRatio="none">
          <path d="M-10 18 Q250 112 500 30 T1010 26" />
          {bulbs.map((i) => {
            const t = (i + 0.5) / BULBS;
            const x = -10 + t * 1020;
            const y = t < 0.5 ? 18 + Math.sin(t * 2 * Math.PI) * 62 + t * 24 : 30 + Math.sin((t - 0.5) * 2 * Math.PI) * 56 - (t - 0.5) * 8;
            return <circle key={i} cx={x.toFixed(1)} cy={(y + 6).toFixed(1)} r="5" style={{ "--t": (i / BULBS) * 0.55 } as CSSProperties} />;
          })}
        </svg>
      </div>

      {/* 3 · palavra gigante atrás da modelo */}
      <p className="ds-word" aria-hidden="true">{word}</p>

      {/* 4 · modelo recortada — uma camada por cor, todas alinhadas ao pixel */}
      <div className="ds-model" style={{ "--ds-ratio": colorways[0] ? colorways[0].imageWidth / colorways[0].imageHeight : 0.42 } as CSSProperties}>
        <span className="ds-floor" aria-hidden="true" />
        {colorways.map((item, index) => <div
          key={item.key}
          ref={(node) => { layersRef.current[index] = node; }}
          className="ds-cut"
          style={{ opacity: index === 0 ? 1 : 0 }}
          aria-hidden={index !== active}
        >
          <Image src={item.image} alt={item.alt} width={item.imageWidth} height={item.imageHeight} sizes="(max-width: 720px) 70vw, 34vw" loading={index === 0 ? "eager" : "lazy"} />
        </div>)}
      </div>

      {/* 5 · brilhos na frente da modelo (andam mais rápido) */}
      <div className="ds-front" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>

      {/* texto e compra (HTML de verdade) */}
      <div className="ds-copy">
        <p className="ds-eyebrow">{eyebrow}</p>
        <h2>{title} <i>{titleAccent}</i></h2>
        <p className="ds-text">{copy}</p>
        <div className="ds-pick" role="group" aria-label="Choose a color">
          {colorways.map((item, index) => <button
            key={item.key}
            type="button"
            className={index === active ? "on" : ""}
            aria-pressed={index === active}
            onClick={() => choose(index)}
          ><span style={{ background: item.swatch }} aria-hidden="true" />{item.label}</button>)}
        </div>
        <div className="ds-buy" aria-live="polite">
          <span className="ds-count">{String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
          <span className="ds-name">{current.name}</span>
          <span className="ds-price" suppressHydrationWarning>{formatMoney(current.price)}</span>
          <Link className="ds-shop" href={current.href}>Shop {current.label.toLowerCase()}</Link>
        </div>
      </div>
      <span className="ds-hint" aria-hidden="true">Scroll to change the color</span>
    </div>
  </section>;
}
