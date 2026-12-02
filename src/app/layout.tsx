import type { Metadata, Viewport } from "next";
import { Sarabun, Geist_Mono } from "next/font/google";
import "./globals.css";
import NavbarMobile from "./components/NavbarMobile";

const sarabun = Sarabun({
  variable: "--font-sarabun",
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#003820",
};

export const metadata: Metadata = {
  title: "Nonghan Hospital IMT Service Hub",
  description: "ระบบบริหารจัดการสำรวจความต้องการสารสนเทศ กลุ่มงานสุขภาพดิจิทัล โรงพยาบาลหนองหาน",
  referrer: "strict-origin-when-cross-origin",
};

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://script.google.com https://script.googleusercontent.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      suppressHydrationWarning
      className={`${sarabun.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP_POLICY} />
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 pb-[76px] md:pb-0">
        {children}
        <NavbarMobile />
      </body>
    </html>
  );
}
