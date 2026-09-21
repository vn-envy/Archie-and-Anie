import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Archie & Anie — Animated diagrams for complex workflows",
  description: "Make complex workflows easy to follow. Turn architecture, user journeys, AI agents and business processes into SVG, PNG and animated isometric diagrams with 193 classified components.",
  icons: {
    icon: "/brand/favicon-v3.svg",
    shortcut: "/brand/favicon-v3.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
