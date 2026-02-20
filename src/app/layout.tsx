import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { FarcasterProvider } from "@/components/FarcasterProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Base URL for production
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "https://YOUR_DOMAIN";

// Farcaster Mini App embed metadata
const miniAppEmbed = {
  version: "1",
  imageUrl: `${BASE_URL}/og-image.png`,
  button: {
    title: "🎮 Play Now",
    action: {
      type: "launch_miniapp",
      name: "Temple Runner",
      url: BASE_URL,
      splashImageUrl: `${BASE_URL}/splash.png`,
      splashBackgroundColor: "#1a1a2e",
    },
  },
};

export const metadata: Metadata = {
  title: "Temple Runner - Farcaster Mini App",
  description: "An endless runner game built with Three.js. Run, jump, and slide through obstacles while collecting coins!",
  openGraph: {
    title: "Temple Runner",
    description: "An endless runner game built with Three.js. Can you beat the high score?",
    images: [`${BASE_URL}/og-image.png`],
  },
  other: {
    "fc:miniapp": JSON.stringify(miniAppEmbed),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Preconnect to Quick Auth server for faster authentication */}
        <link rel="preconnect" href="https://auth.farcaster.xyz" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-black`}
      >
        <FarcasterProvider>
          {children}
        </FarcasterProvider>
      </body>
    </html>
  );
}
