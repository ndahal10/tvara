import type { Metadata } from "next";
import { Geist, Geist_Mono, Anton } from "next/font/google";
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tvara-app.com'),
  title: {
    default: 'Tvara — Train Smarter. Race Faster.',
    template: '%s — Tvara',
  },
  description: 'AI-powered adaptive running coach. Personalized training plans built around your data, not a generic template.',
  openGraph: {
    title: 'Tvara — Train Smarter. Race Faster.',
    description: 'AI-powered adaptive running coach. Personalized training plans built around your data, not a generic template.',
    siteName: 'Tvara',
    images: [{ url: '/pic3.jpeg', width: 1200, height: 630, alt: 'Tvara' }],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tvara — Train Smarter. Race Faster.',
    description: 'AI-powered adaptive running coach.',
    images: ['/pic3.jpeg'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} ${anton.variable} antialiased`}>
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(function(){var t=localStorage.getItem('theme');var d=(!t&&window.matchMedia('(prefers-color-scheme: light)').matches)?'light':t||'dark';document.documentElement.setAttribute('data-theme',d);})();`,
          }}
        />
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
