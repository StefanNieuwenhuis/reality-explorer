import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import Header from "../components/layout/Header";
import Navigation from "../components/layout/Navigation";
import Footer from "../components/layout/Footer";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Reality Explorer — Understand how everything connects",
    template: "%s | Reality Explorer",
  },
  description:
    "Explore mathematics, physics, cosmology and philosophy through interactive scientific discovery journeys, simulations and interconnected knowledge.",
  applicationName: "Reality Explorer",
  keywords: [
    "mathematics",
    "physics",
    "cosmology",
    "philosophy",
    "science",
    "interactive simulations",
    "scientific discovery",
  ],
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-3 focus:text-background"
        >
          Skip to content
        </a>

        <Header />

        <div className="border-b border-border bg-background">
          <div className="page-container">
            <Navigation />
          </div>
        </div>

        <div id="main-content" tabIndex={-1} className="flex-1">
          {children}
        </div>

        <Footer />
      </body>
    </html>
  );
}
