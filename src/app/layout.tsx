import type { Metadata, Viewport } from "next";
import "@fontsource-variable/baloo-2";
import "@fontsource/mukta/latin-400.css";
import "@fontsource/mukta/latin-600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "FolkFrame: turn a photo into Indian folk art",
  description: "Paint your photo in Warli, Madhubani, Pattachitra and other styles. It runs in your browser, so the photo never leaves your device.",
};
export const viewport: Viewport = { themeColor: "#a9c8e8" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
