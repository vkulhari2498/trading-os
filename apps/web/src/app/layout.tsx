import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { QueryProvider } from '@/components/providers/query-provider';
import { SessionWrapper } from '@/components/providers/session-wrapper';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'TradingOS',
    template: '%s | TradingOS',
  },
  description:
    'The operating system for discretionary traders. Transform trades into evidence, evidence into knowledge, knowledge into better decisions.',
  keywords: ['trading', 'journal', 'analytics', 'performance', 'discretionary trading'],
  authors: [{ name: 'TradingOS' }],
  creator: 'TradingOS',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f6f8' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1117' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${GeistSans.variable} ${GeistMono.variable} font-sans`}>
        <SessionWrapper>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <QueryProvider>{children}</QueryProvider>
          </ThemeProvider>
        </SessionWrapper>
      </body>
    </html>
  );
}
