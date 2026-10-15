import type { Metadata } from "next";
import "./globals.css";
import "./product-polish.css";
import {ProductMotion} from '@/components/product-motion';

export const metadata: Metadata = {
  title: "Archie & Anie — Animated diagrams for complex workflows",
  description: "Archie & Anie turns a doc, README, whiteboard photo or config into an accurate, animated isometric diagram that tells its own story, captioned and ready to post, teach from or ship as 1080p video.",
  icons: {
    icon: "/brand/favicon.svg?v=4",
    shortcut: "/brand/favicon.svg?v=4",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased"><ProductMotion/>{children}</body>
    </html>
  );
}
