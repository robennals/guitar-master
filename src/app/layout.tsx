import type { Metadata } from 'next';
import { Fraunces, Inter } from 'next/font/google';
import Script from 'next/script';
import { CatalogProvider } from '@/components/CatalogProvider';
import { buildCatalog } from '@/content/catalog';
import { loadContent } from '@/content/load';
import { getAccountProgress } from '@/progress/account';
import { ProgressProvider } from '@/progress/ProgressProvider';
import { Nav } from '@/components/Nav';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces' });

export const metadata: Metadata = {
  title: 'Guitar Master',
  description: 'Learn to play, understand, improvise and write on guitar.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccountProgress();
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="min-h-screen bg-[#faf8f5] font-sans text-stone-900">
        <CatalogProvider catalog={buildCatalog(loadContent())}>
          <ProgressProvider account={account}>
            <Nav />
            {children}
          </ProgressProvider>
        </CatalogProvider>
        {/* Cookieless analytics (github.com/robennals/analytics): no cookies, no ids kept across visits. */}
        <Script src="https://a.ennals.org/a.js" data-site="guitar" strategy="afterInteractive" />
      </body>
    </html>
  );
}
