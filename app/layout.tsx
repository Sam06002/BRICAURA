import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description = "your rental game, locked in.";

export const metadata: Metadata = {
  metadataBase: new URL("https://bricaura-crm.vercel.app"),
  title: "BRICAURA - Real Estate Property & Tenant Management",
  description,
  openGraph: {
    title: "BRICAURA",
    description,
    type: "website",
    images: [{ url: "/shareimg.png", width: 1731, height: 909, alt: "BRICAURA" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BRICAURA",
    description,
    images: [{ url: "/shareimg.png", alt: "BRICAURA" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistSans.className} ${geistMono.variable} antialiased min-h-screen bg-background text-foreground`}
      >
        {children}
      </body>
    </html>
  );
}
