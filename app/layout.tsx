import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Archie & Anie — Your backend deserves a frontend",
  description: "Turn architecture documents into SVG, PNG, and animated isometric diagrams for your website.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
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
