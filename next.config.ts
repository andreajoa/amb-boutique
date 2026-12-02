import type { NextConfig } from "next";
import retired from "./imports/catalog-retired-20261028.json";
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
      source: "/:dir(products|editorial|holiday|images)/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=86400, stale-while-revalidate=31536000" }],
    }];
  },
  async redirects() {
    return Object.entries(retiredProducts).map(([from, to]) => ({
      source: `/products/${from}`,
      destination: `/products/${to}`,
      permanent: true,
    }));
  },
};

export default nextConfig;
