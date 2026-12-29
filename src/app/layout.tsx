import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  title: "A Little Christmas in London",
  description: "A magical Christmas world, made just for you.",
  robots: { index: false, follow: false }, // private photographs: keep it out of search engines
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#101A32",
};

/** Photographs and the camera picture stay on this device: the page may only talk to its own server. (The dev server needs its own live connection.) */
const ONLY_HERE = `connect-src 'self' blob: data:${process.env.NODE_ENV === "development" ? " ws: wss:" : ""}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <head>
        <meta httpEquiv="Content-Security-Policy" content={ONLY_HERE} />
      </head>
      <body>{children}</body>
    </html>
  );
}
