import type { MetadataRoute } from "next";
import { SITE_URL } from "./site";

const privatePaths = ["/api/", "/cart", "/account", "/checkout/"];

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
