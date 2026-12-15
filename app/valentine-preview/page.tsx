import type { Metadata } from "next";
import { ValentineHome } from "../valentine-window/valentine-home";
import { ValentinePreviewProvider } from "../valentine-window/valentine-context";

export const metadata: Metadata = {
  title: "Valentine's Day U.S. Preview",
  description: "Local preview of the AMB BOUTIQUE U.S. Valentine's Day seasonal storefront.",
  robots: { index: false, follow: false },
};

export default function ValentinePreviewPage() {
  return (
    <ValentinePreviewProvider>
      <ValentineHome />
    </ValentinePreviewProvider>
  );
}
