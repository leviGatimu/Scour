import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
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

/** Document frame only. Each route group supplies its own shell: public discovery, auth, or private app. */
export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${nunito.variable} ${manrope.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-[12px] bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
