import type { Metadata } from 'next';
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
        <ProgressProvider account={account}>
          <Nav />
          {children}
        </ProgressProvider>
      </body>
    </html>
  );
}
