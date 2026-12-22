import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { site } from "@/content/site";
import "./globals.css";

// latin-ext carries ğ, ş, ı and İ; the width axis gives headlines their wide cut.
const mona = Mona_Sans({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font", display: "swap" });

const { name: title, description } = site;
const images = [{ url: "/og.png", width: 1200, height: 630, alt: "A black chip with light leaking from under its lid" }];

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title,
  description,
  openGraph: { title, description, url: "/", type: "website", images },
  twitter: { card: "summary_large_image", title, description, images },
};

export const viewport: Viewport = { themeColor: "#050506", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={mona.variable}>
      <body>{children}</body>
    </html>
  );
}
