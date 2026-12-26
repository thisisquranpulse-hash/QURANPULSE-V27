import type { Metadata } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono, Amiri } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-ui",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-mono-ui",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#131438" },
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
  ],
};

export const metadata: Metadata = {
  title: "QuranPulse - App Mengaji AI Pertama Malaysia",
  description:
    "Belajar baca Al-Quran dengan AI Ustaz. Iqra 1-6 lengkap, waktu solat JAKIM, dan 15+ tool ibadah. Percuma untuk mula.",
  keywords: [
    "app mengaji",
    "belajar quran",
    "iqra online",
    "waktu solat JAKIM",
    "AI ustaz",
    "quran malaysia",
    "quran pulse",
  ],
  authors: [{ name: "QuranPulse" }],
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "QuranPulse",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/icons/icon-192x192.png",
  },
  openGraph: {
    title: "QuranPulse - App Mengaji AI Pertama Malaysia",
    description:
      "Belajar baca Al-Quran dengan AI Ustaz. Iqra 1-6 lengkap, waktu solat JAKIM.",
    siteName: "QuranPulse",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "QuranPulse - App Mengaji AI Pertama Malaysia",
    description: "Belajar baca Al-Quran dengan AI Ustaz. Iqra 1-6 lengkap.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ms" suppressHydrationWarning>
      <body
        className={`${plusJakarta.variable} ${plexMono.variable} ${amiri.variable} antialiased`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
