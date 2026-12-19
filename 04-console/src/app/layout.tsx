import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Crisis Command — Klymb Problem 3",
  description:
    "A 5,000-attendee college festival. Three interruptions, three hours, one plan. Register, pick a crisis case, and command the recovery — your runs live in your browser's IndexedDB.",
  keywords: [
    "Crisis Manager",
    "Klymb Hackathon",
    "event crisis simulation",
    "festival budget planning",
    "IndexedDB",
  ],
  openGraph: {
    title: "Crisis Command — Klymb Problem 3",
    description:
      "Handle a cancelled speaker, two closed venues and a 30% budget cut. Scored against the official rubric.",
    type: "website",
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
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
