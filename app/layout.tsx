import type { Metadata } from "next";
import "./globals.css";
import "./product-polish.css";
import {ProductMotion} from '@/components/product-motion';

export const metadata: Metadata = {
  title: "Archie & Anie — Animated diagrams for complex workflows",
  description: "Make complex workflows easy to follow. Turn architecture, user journeys, business processes, science and learning into SVG, PNG and animated isometric diagrams with 385 classified components.",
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
