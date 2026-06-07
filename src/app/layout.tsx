import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sistema de Préstamos Audiovisuales - Universidad",
  description: "Sistema de control de préstamos de equipos audiovisuales para la universidad. Gestiona solicitudes, equipos y devoluciones.",
  keywords: ["préstamos", "audiovisuales", "universidad", "equipos", "gestión"],
  authors: [{ name: "Universidad" }],
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "Sistema de Préstamos Audiovisuales",
    description: "Gestión de préstamos de equipos audiovisuales",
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
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
