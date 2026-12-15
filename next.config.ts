import type { NextConfig } from "next";
import retired from "./imports/catalog-retired-20261028.json";
import renamed from "./imports/catalog-renamed-20261205.json";
import { MEDIA_DEVICE_SIZES, MEDIA_IMAGE_SIZES } from "./app/media-widths";

// Páginas retiradas (duplicatas e cores que o fornecedor não vende); lista em imports/.
const retiredProducts: Record<string, string> = retired.redirects;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(process.env.AMB_STANDALONE === "1" ? {
    output: "standalone",
    outputFileTracingExcludes: { "/*": ["./public/**/*"] },
  } : {}),
  poweredByHeader: false,
  serverExternalPackages: ["pg", "sharp"],
  // Fotos redimensionadas pela rota /media (app/media/[...path]); a Cloudflare guarda cada tamanho.
  images: {
    loader: "custom",
    loaderFile: "./app/image-loader.ts",
    deviceSizes: MEDIA_DEVICE_SIZES,
    imageSizes: MEDIA_IMAGE_SIZES,
  },
  async headers() {
    // Sem isto a Cloudflare pergunta à VM a cada foto (~1 s cada). Agora serve da borda.
    return [{
      source: "/:dir(products|editorial|holiday|valentine|images)/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=86400, stale-while-revalidate=31536000" }],
    }];
  },
  async redirects() {
    const retiredRedirects = Object.entries(retiredProducts).flatMap(([from, to]) => [
      { source: `/products/${from}`, destination: `/products/${to}`, permanent: true },
      // Mesma regra nas lojas por país (/ca, /uk, /au, /nz).
      { source: `/:country(ca|uk|au|nz)/products/${from}`, destination: `/:country/products/${to}`, permanent: true },
    ]);
    // Slugs renomeados (ex.: Renova → Rivelle, o Google lia "Renova" como remédio): página, fotos e /media.
    const renamedRedirects = Object.entries(renamed.redirects as Record<string, string>).flatMap(([from, to]) => [
      { source: `/products/${from}`, destination: `/products/${to}`, permanent: true },
      { source: `/:country(ca|uk|au|nz)/products/${from}`, destination: `/:country/products/${to}`, permanent: true },
      { source: `/products/${from}/:file*`, destination: `/products/${to}/:file*`, permanent: true },
      { source: `/media/products/${from}/:file*`, destination: `/media/products/${to}/:file*`, permanent: true },
    ]);
    return [
      // Um host só para o Google: ambboutique.online → www (301). /api fica de fora (webhooks do Stripe,
      // Store Manager e e-mail fazem POST no apex e um redirect quebraria a chamada).
      {
        source: "/:path((?!api/).*)",
        has: [{ type: "host" as const, value: "ambboutique.online" }],
        destination: "https://www.ambboutique.online/:path",
        permanent: true,
      },
      ...retiredRedirects,
      ...renamedRedirects,
    ];
  },
};

export default nextConfig;
