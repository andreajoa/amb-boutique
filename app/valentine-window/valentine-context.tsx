"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { valentineWindowActive } from "../valentine/window";

const ValentinePreviewContext = createContext(false);

const PREVIEW_SESSION_KEY = "amb-valentine-preview-v1";
const PREVIEW_LOCALHOST_KEY = "amb-valentine-local-preview-v1";
const PREVIEW_EVENT = "amb-valentine-preview-change";

function isLocalPreviewHost(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
}

function readClientPreviewActive(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const param = params.get("valentine");
    if (param === "0") return false;
    if (param === "1") return true;
    if (window.sessionStorage.getItem(PREVIEW_SESSION_KEY) === "1") return true;
    if (isLocalPreviewHost() && window.localStorage.getItem(PREVIEW_LOCALHOST_KEY) === "1") return true;
  } catch {
    return false;
  }
  return false;
}

export function enableValentineClientPreview(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PREVIEW_SESSION_KEY, "1");
    if (isLocalPreviewHost()) {
      window.localStorage.setItem(PREVIEW_LOCALHOST_KEY, "1");
    }
    window.dispatchEvent(new Event(PREVIEW_EVENT));
  } catch {
    // Storage blocked in private mode; context still covers current tree.
  }
}

const subscribe = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 60_000);
  window.addEventListener(PREVIEW_EVENT, onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener(PREVIEW_EVENT, onChange);
    window.removeEventListener("popstate", onChange);
  };
};

/**
 * Verdadeiro quando:
 * 1) A janela automática de Valentine's Day está ativa (02/01/2027 00:00 NY até 14/02/2027 23:59 NY), OU
 * 2) Estamos em rota Valentine (`/valentine-preview`, `/valentine*`) ou navegando na sessão de prévia iniciada por ela
 *    (assim páginas de coleção `/collections/*`, produto `/products/*` e `/cart` abrem no tema Valentine durante a revisão antes de 02/01).
 */
export function useValentineWindow(): boolean {
  const forcedPreview = useContext(ValentinePreviewContext);
  const active = useSyncExternalStore(
    subscribe,
    () => valentineWindowActive() || readClientPreviewActive(),
    () => valentineWindowActive(),
  );
  const isActive = forcedPreview || active;
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("valentine") === "1") {
      enableValentineClientPreview();
    } else if (readClientPreviewActive()) {
      window.dispatchEvent(new Event(PREVIEW_EVENT));
    }
  }, []);
  useEffect(() => {
    if (!isActive) return;
    document.documentElement.classList.add("vw-season");
    document.documentElement.classList.remove("hw-season");
  }, [isActive]);
  return isActive;
}

/**
 * Antes de 02/01/2027 (durante a revisão de prévia), o link Home mantém a navegação em `/valentine-preview`.
 * A partir de 02/01/2027 00:00 NY, aponta automaticamente para `/`.
 */
export function useValentineHomeHref(): string {
  const scheduled = useSyncExternalStore(
    subscribe,
    () => valentineWindowActive(),
    () => valentineWindowActive(),
  );
  return scheduled ? "/" : "/valentine-preview";
}

export function ValentinePreviewProvider({
  children,
  persistSession = true,
}: {
  children: ReactNode;
  persistSession?: boolean;
}) {
  useEffect(() => {
    if (persistSession) {
      enableValentineClientPreview();
    }
    const hadHoliday = document.documentElement.classList.contains("hw-season");
    document.documentElement.classList.add("vw-season");
    document.documentElement.classList.remove("hw-season");
    return () => {
      if (!persistSession && !valentineWindowActive() && !readClientPreviewActive()) {
        document.documentElement.classList.remove("vw-season");
        if (hadHoliday) document.documentElement.classList.add("hw-season");
      }
    };
  }, [persistSession]);
  return <ValentinePreviewContext.Provider value={true}>{children}</ValentinePreviewContext.Provider>;
}
