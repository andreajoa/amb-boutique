"use client";

const previewKey = "amb-social-preview-v1";

/**
 * True when the visitor is inside the Instagram/Facebook in-app browser (or arrived
 * from an Instagram/Facebook link). Inside Instagram, a link that is closed stays
 * minimised as a bar at the bottom of the app showing the top of this page.
 * `?bubble=1` forces the social mode for previews on a normal browser.
 */
export function isSocialInApp(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const source = (params.get("utm_source") || "").toLowerCase();
    if (params.get("bubble") === "1" || ["ig", "instagram", "fb", "facebook"].includes(source)) {
      window.sessionStorage.setItem(previewKey, "1");
    }
    if (window.sessionStorage.getItem(previewKey) === "1") return true;
  } catch {
    // Storage can be blocked; fall back to the user agent check.
  }
  return /Instagram|FBAN|FBAV|FB_IAB/i.test(window.navigator.userAgent || "");
}
