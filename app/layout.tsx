import {ClerkProvider} from "@clerk/nextjs";
import { shadcn } from "@clerk/ui/themes";
import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

// Inter is the de-facto SaaS UI typeface (Stripe/Linear/Vercel-class). Mapped to
// --font-sans so Tailwind's `font-sans` picks it up app-wide. `display: "swap"`
// avoids invisible text while the webfont loads.
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Axion — AI Infrastructure for Modern Applications",
  description:
    "Axion is AI infrastructure for production teams — gateway, memory, and MCP on one unified control plane.",
  openGraph: {
    title: "Axion — AI Infrastructure for Modern Applications",
    description:
      "Axion is AI infrastructure for production teams — gateway, memory, and MCP on one unified control plane.",
    siteName: "Axion",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Axion — AI Infrastructure for Modern Applications",
    description:
      "Axion is AI infrastructure for production teams — gateway, memory, and MCP on one unified control plane.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${geistMono.variable} antialiased`}
      >
        <ClerkProvider appearance={{ theme: shadcn }}>
          <TooltipProvider delayDuration={200}>
            <Providers>{children}</Providers>
            <Toaster />
          </TooltipProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}