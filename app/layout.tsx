import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Archie & Anie — Architecture diagrams that move",
  description: "Turn architecture, UX and business workflow documents into SVG, PNG, and animated isometric diagrams. Explore 193 classified components.",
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
