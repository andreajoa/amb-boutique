import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { MEDIA_DIRS, MEDIA_WIDTHS } from "../../media-widths";

export const runtime = "nodejs";

// /media/<largura>/<caminho em public> -> foto redimensionada em WebP.
// A URL termina em .webp: a Cloudflare guarda na borda e só pede à VM quando expira.
const PUBLIC_ROOT = path.join(process.cwd(), "public");
const RASTER = /\.(webp|jpe?g|png|avif)$/i;
const CACHE_CONTROL = "public, max-age=86400, s-maxage=86400, stale-while-revalidate=31536000";

type Entry = { body: Uint8Array; type: string };
const MEMORY_LIMIT = 96 * 1024 * 1024;
const memory = new Map<string, Entry>();
let memoryBytes = 0;
const inflight = new Map<string, Promise<Entry>>();

// No máximo 2 conversões ao mesmo tempo para não travar a VM.
let running = 0;
const queue: Array<() => void> = [];
async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= 2) await new Promise<void>((resolve) => queue.push(resolve));
  running++;
  try { return await fn(); } finally { running--; queue.shift()?.(); }
}

function remember(key: string, entry: Entry) {
  if (entry.body.byteLength > 4 * 1024 * 1024) return;
  memory.set(key, entry);
  memoryBytes += entry.body.byteLength;
  for (const [oldKey, old] of memory) {
    if (memoryBytes <= MEMORY_LIMIT) break;
    memory.delete(oldKey);
    memoryBytes -= old.body.byteLength;
  }
}

const TYPES: Record<string, string> = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".avif": "image/avif" };

async function render(file: string, width: number): Promise<Entry> {
  const source = await readFile(file);
  return withSlot(async () => {
    const image = sharp(source, { failOn: "none" });
    const meta = await image.metadata();
    // Já é menor que o pedido: devolve o original, sem recomprimir.
    if (meta.width && meta.width <= width) return { body: new Uint8Array(source), type: TYPES[path.extname(file).toLowerCase()] || "application/octet-stream" };
    const body = await image.rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
    return { body: new Uint8Array(body), type: "image/webp" };
  });
}

export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const [widthPart, ...rest] = (await params).path;
  const width = Number(widthPart);
  if (!MEDIA_WIDTHS.has(width) || !MEDIA_DIRS.includes(rest[0]) || rest.length < 2) return new Response("Not found", { status: 404 });

  const relative = rest.map((part) => decodeURIComponent(part)).join("/");
  const file = path.resolve(PUBLIC_ROOT, relative);
  if (!file.startsWith(PUBLIC_ROOT + path.sep) || !RASTER.test(file)) return new Response("Not found", { status: 404 });

  let mtime: number;
  try { mtime = (await stat(file)).mtimeMs; } catch { return new Response("Not found", { status: 404 }); }

  const key = `${width}:${relative}:${mtime}`;
  let entry = memory.get(key);
  if (!entry) {
    let pending = inflight.get(key);
    if (!pending) {
      pending = render(file, width).finally(() => inflight.delete(key));
      inflight.set(key, pending);
    }
    try { entry = await pending; } catch { return new Response("Not found", { status: 404 }); }
    remember(key, entry);
  }

  return new Response(entry.body as BodyInit, {
    headers: { "Content-Type": entry.type, "Cache-Control": CACHE_CONTROL, "X-Content-Type-Options": "nosniff" },
  });
}
