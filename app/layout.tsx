import LiveAutoSync from '@/components/LiveAutoSync';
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

export const metadata: Metadata = {
  manifest: "/manifest.json",
  title: "VyaparSetu - Smart Business Manager",
  description: "Simple. Smart. For Every Shop.",
};
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
          <html
      lang="en"
      style={{ colorScheme: 'light' }}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><LiveAutoSync />
        {children}</body>
    </html>
  );
}
