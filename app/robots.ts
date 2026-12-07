import type { MetadataRoute } from "next";
import { SITE_URL } from "./site";

// "?_rsc=" são os pré-carregamentos internos do Next.js (React Server Components).
// Robôs que renderizam a página (OAI-SearchBot, meta-webindexer) disparavam dezenas
// deles por página e estouraram a cota de requisições da Cloudflare em 07/12/2026.
// Não são páginas: bloquear não tira nada do índice.
const privatePaths = ["/api/", "/cart", "/account", "/checkout/", "/*?_rsc=", "/*&_rsc="];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: privatePaths },
      // Buscadores de IA liberados de forma explícita (GEO): mesmas regras do "*".
      ...[
        "OAI-SearchBot",
        "ChatGPT-User",
        "GPTBot",
        "PerplexityBot",
        "Perplexity-User",
        "ClaudeBot",
        "Claude-SearchBot",
        "Claude-User",
        "anthropic-ai",
        "Google-Extended",
        "Applebot-Extended",
        "Bingbot",
        "DuckAssistBot",
        "Amazonbot",
        "meta-externalagent",
        "CCBot",
      ].map((userAgent) => ({ userAgent, allow: "/", disallow: privatePaths })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
