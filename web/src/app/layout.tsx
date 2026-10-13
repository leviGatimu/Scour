import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { serverEnv } from '@/server/env';
import './globals.css';

// Vendored fonts keep both build and runtime independent of Google Fonts.
const nunito = localFont({
  src: './fonts/nunito-latin.woff2',
  weight: '700 900',
  variable: '--font-nunito',
  display: 'swap',
});
const manrope = localFont({
  src: './fonts/manrope-latin.woff2',
  weight: '400 800',
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Scour · Find the right school for you', template: '%s · Scour' },
  description:
    'Find realistic school and programme options in Rwanda by your needs, budget and area. Free, no account needed.',
  icons: { icon: '/brand/scour-icon.svg' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#fffcf4' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  const { SCOUR_ENVIRONMENT: environment } = serverEnv();
  return (
    <html lang="en" className={`${nunito.variable} ${manrope.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-[12px] bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to main content
        </a>
        <Header environment={environment} />
        <div className="flex-1">{children}</div>
        <Footer environment={environment} />
      </body>
    </html>
  );
}
