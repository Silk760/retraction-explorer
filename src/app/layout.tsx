import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Navbar from "@/components/ui/Navbar";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Saudi Retraction Explorer",
  description: "Explore and visualize paper retractions from Saudi Arabian universities and research institutions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} font-sans antialiased bg-slate-50 text-slate-900 min-h-screen flex flex-col`}>
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-4 text-center text-sm text-slate-500">
          <p>Saudi Retraction Explorer &mdash; Data from <a href="https://retractionwatch.com/" className="text-green-700 hover:underline" target="_blank" rel="noopener noreferrer">Retraction Watch</a> via Crossref</p>
        </footer>
      </body>
    </html>
  );
}
