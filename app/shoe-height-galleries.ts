export function reviewedShoeGallery(slug: string): string[] {
  return ["front", "back", "left", "right"].map((view) => `/products/${slug}/${view}-studio.webp`);
}
