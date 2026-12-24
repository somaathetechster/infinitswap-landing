import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const jakarta = localFont({ src: "./fonts/GeistVF.woff", variable: "--font-jakarta", display: "swap" });
const inter = localFont({ src: "./fonts/GeistVF.woff", variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.infinitswap.ai"),
  title: { default: "Infinitswap", template: "%s | Infinitswap" },
  description: "Pay and get paid across seven African countries, on WhatsApp, the web or through one API.",
  openGraph: { siteName: "Infinitswap", type: "website", locale: "en_GB", images: [{ url: "/site/share.jpg", width: 1200, height: 630, alt: "Infinitswap: pay and get paid across seven countries" }] },
  twitter: { card: "summary_large_image", site: "@infinitswap", images: ["/site/share.jpg"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={jakarta.variable + " " + inter.variable}><body>{children}</body></html>;
}
