import { findGuide } from "../../../guides/data";
import { renderGuideMarkdown } from "../../shared";

export const revalidate = 3600;

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cleanSlug = slug.replace(/\.md$/i, "");
  const guide = findGuide(cleanSlug);
  const markdown = guide ? renderGuideMarkdown(guide) : null;

  if (!markdown) {
    return new Response("Style guide not found.\n", {
      status: 404,
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }

  return new Response(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
