import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import "./heels.css";
import { StoreProvider } from "./store-provider";
import { holidayWindowActive } from "./holiday/window";
import { holidayFontClass } from "./holiday-window/fonts";
import { valentineWindowActive } from "./valentine/window";
import { CookieConsent } from "./cookie-consent";
import { StructuredData } from "./structured-data";
import { ScrollReveal } from "./scroll-reveal";
import { MarketingPopup } from "./marketing-popup";
import { StoryBubble } from "./story-bubble";
import { AnalyticsTracker } from "./analytics-tracker";
import { GA4EcommerceTracker } from "./ga4-ecommerce-tracker";
import { AhrefsAnalytics } from "./ahrefs-analytics";
import { PremiumInteractions } from "./premium-interactions";

import { SITE_URL as siteUrl } from "./site";
const googleAnalyticsId = "G-DWG9XEX8VS";
const defaultTitle = "AMB BOUTIQUE | Occasion & Date-Night Dresses, Winter Knits & Bags";
const defaultDescription = "Shop women’s date-night & wedding-guest dresses, blazer midis, sweater knits, bags & heels. Free US shipping $99+; tracked to CA, UK, AU & NZ.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "AMB BOUTIQUE",
  title: { default: defaultTitle, template: "%s | AMB BOUTIQUE" },
  description: defaultDescription,
  keywords: [
    "women's online boutique",
    "Valentine's Day dresses",
    "winter date night dresses",
    "red double breasted blazer midi dress",
    "burgundy ribbed turtleneck midi dress",
    "blush pink sweater midi dress",
    "Galentine's Day outfits",
    "Valentine's Day gifts for her under $100",
    "winter wedding guest dresses",
    "velvet midi dresses",
    "quilted chain crossbody bag",
    "pointed toe scarlet heels",
    "women's matching sets",
    "rompers for women",
    "AMB Boutique",
  ],
  authors: [{ name: "AMB BOUTIQUE", url: siteUrl }],
  creator: "AMB BOUTIQUE",
  publisher: "AMB BOUTIQUE",
  category: "Women’s fashion",
  alternates: {
    canonical: "/",
    types: { "text/markdown": `${siteUrl}/llms.txt` },
  },
  verification: {
    google: "nHRFB2Xi3i90p-W22D8HHVorNaelyu2-uavpm5INxpY",
    other: {
      "p:domain_verify": "609dd2d6c2bcaf7c6bb74981abb48c30",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: "AMB BOUTIQUE",
    title: defaultTitle,
    description: defaultDescription,
    url: siteUrl,
    locale: "en_US",
    alternateLocale: ["en_CA", "en_GB", "en_AU", "en_NZ"],
    images: [
      {
        url: "/images/hero-01.webp",
        width: 1774,
        height: 887,
        alt: "AMB BOUTIQUE women’s fashion edit",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: ["/images/hero-01.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={holidayWindowActive() ? `hw-season ${holidayFontClass}` : valentineWindowActive() ? `vw-season ${holidayFontClass}` : holidayFontClass}>
      <body>
        <Script id="google-analytics-bootstrap" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            window.gtag = window.gtag || gtag;
            var ambConsent = 'denied';
            try {
              var savedConsent = JSON.parse(localStorage.getItem('amb-cookie-consent-v1') || 'null');
              if (savedConsent && savedConsent.value === 'all') ambConsent = 'granted';
            } catch (e) {}
            gtag('consent', 'default', {
              analytics_storage: ambConsent,
              ad_storage: 'denied',
              ad_user_data: 'denied',
              ad_personalization: 'denied',
              wait_for_update: 500
            });
            gtag('js', new Date());
            gtag('config', '${googleAnalyticsId}', { send_page_view: false });
          `}
        </Script>
        <Script
          id="google-analytics-loader"
          src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`}
          strategy="afterInteractive"
        />
        <StructuredData />
        <StoreProvider>
          {children}
          <AnalyticsTracker />
          <GA4EcommerceTracker />
          <AhrefsAnalytics />
          <ScrollReveal />
          <PremiumInteractions />
          <CookieConsent />
          <StoryBubble />
          <MarketingPopup />
        </StoreProvider>
      </body>
    </html>
  );
}
