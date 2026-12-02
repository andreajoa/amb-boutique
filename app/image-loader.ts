"use client";

import { MEDIA_DIRS } from "./media-widths";

const RASTER = /\.(webp|jpe?g|png|avif)$/i;

// Loader do next/image: /products/x/front.webp -> /media/640/products/x/front.webp
// A URL termina em .webp, então a Cloudflare guarda no cache da borda (o /_next/image não é guardado).
export default function ambImageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (!src.startsWith("/") || src.startsWith("//")) return src;
  const [pathname, query] = src.split("?");
  const dir = pathname.split("/")[1];
  if (!MEDIA_DIRS.includes(dir) || !RASTER.test(pathname)) return src;
  return `/media/${width}${pathname}${query ? `?${query}` : ""}`;
}
