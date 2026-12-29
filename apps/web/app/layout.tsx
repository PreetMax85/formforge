import type { Metadata } from "next";
import { Space_Grotesk, Inter, Newsreader } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { GlobalProviders } from "~/providers/global";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

// The paper theme's serif.
const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-form-serif",
  preload: false,
});

const jetbrainsMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "FormForge: forms people enjoy finishing",
  description: "Build a form, give it a theme and share the link. One question at a time, on phones and laptops.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: browser extensions (Brave's built-in
    // dark-mode handler, Dark Reader, etc.) inject style="color-scheme:dark"
    // onto <html> before React hydrates. The mismatch is cosmetic and React
    // can't patch it, so we explicitly opt out of warning on this one node.
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable} ${newsreader.variable}`}>
        <GlobalProviders>{children}</GlobalProviders>
      </body>
    </html>
  );
}
