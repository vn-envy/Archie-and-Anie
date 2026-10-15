import type { Metadata } from "next";
import "./globals.css";
import "./product-polish.css";
import {ProductMotion} from '@/components/product-motion';

const title="Archie & Anie — Animated diagrams for complex workflows";
const description="Archie & Anie turns a doc, README, whiteboard photo or config into an accurate, animated isometric diagram that tells its own story, captioned and ready to post, teach from or ship as 1080p video.";
// The link card for archieanie.app on X, LinkedIn, Slack and the rest. Share pages (/s/{id}) set their own.
const card={url:"/og.png",width:1200,height:630,alt:"Archie & Anie: Show how it works. A refund flow drawn as an animated isometric diagram."};

export const metadata: Metadata = {
  metadataBase: new URL("https://archieanie.app"),
  title,
  description,
  openGraph: {type:"website",siteName:"Archie & Anie",url:"/",title,description,images:[card]},
  twitter: {card:"summary_large_image",site:"@UnCorped",title,description,images:[card]},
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
