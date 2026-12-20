import type { Metadata } from 'next';
import { CatalogProvider } from '@/components/CatalogProvider';
import { buildCatalog } from '@/content/catalog';
import { loadContent } from '@/content/load';
import { getAccountProgress } from '@/progress/account';
import { ProgressProvider } from '@/progress/ProgressProvider';
import { Nav } from '@/components/Nav';
import './globals.css';

export const metadata: Metadata = {
  title: 'Guitar Master',
  description: 'Learn to play, understand, improvise and write on guitar.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccountProgress();
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-50 text-stone-900">
        <CatalogProvider catalog={buildCatalog(loadContent())}>
          <ProgressProvider account={account}>
            <Nav />
            {children}
          </ProgressProvider>
        </CatalogProvider>
      </body>
    </html>
  );
}
