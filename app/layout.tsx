import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Great_Vibes, Inter, Montserrat, Playfair_Display } from "next/font/google";
import { SiteUrlProvider } from "@/components/SiteUrl";
import { StagingBadge } from "@/components/StagingBadge";
import { isStaging } from "@/lib/env";
import { APP_NAME } from "@/lib/site";
import { siteUrl } from "@/lib/siteUrl";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], style: ["normal", "italic"] });
// Extra faces for invite card designs (lib/cardDesign.ts). Not preloaded: only card previews use them.
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500"],
  style: ["normal", "italic"],
  preload: false,
});
const greatVibes = Great_Vibes({ variable: "--font-greatvibes", subsets: ["latin"], weight: "400", preload: false });
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["500"], style: ["normal", "italic"], preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Personal QR invitations on WhatsApp and one-scan-only gate check-in for weddings and events.",
  // The staging copy must never show up in search results.
  ...(isStaging() ? { robots: { index: false, follow: false } } : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#131110" },
  ],
};

// Runs before first paint so there is no flash of the wrong theme. "theme" in localStorage is the
// person's choice (light / dark); no entry = follow the phone or laptop setting. ?theme=light|dark forces
// one for that page view only (handy for screenshots). Also marks that
// scripts run, so entrance animations never hide content when they don't.
const themeScript = `try{document.documentElement.classList.add("js");var q=new URLSearchParams(location.search).get("theme"),t=q==="light"||q==="dark"?q:localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const fonts = [inter, playfair, cormorant, greatVibes, montserrat].map((f) => f.variable).join(" ");
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${fonts} antialiased`}>
        <SiteUrlProvider value={siteUrl()}>{children}</SiteUrlProvider>
        {isStaging() && <StagingBadge />}
      </body>
    </html>
  );
}
