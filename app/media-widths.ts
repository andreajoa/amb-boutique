// Larguras que o next/image pode pedir. Poucas larguras = mais acertos no cache da CDN.
// Usado pelo next.config (srcset) e pela rota /media (valida o pedido).
export const MEDIA_DEVICE_SIZES = [384, 640, 828, 1080, 1440, 1920];
export const MEDIA_IMAGE_SIZES = [96, 160, 256];
export const MEDIA_WIDTHS = new Set([...MEDIA_IMAGE_SIZES, ...MEDIA_DEVICE_SIZES]);

// Pastas de public/ que podem ser redimensionadas.
export const MEDIA_DIRS = ["products", "editorial", "holiday", "valentine", "images"];
