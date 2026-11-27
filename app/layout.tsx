import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GhostHop | Zero-Trace, Non-Custodial Cross-Chain Crypto Swaps',
  description: 'Swap crypto across chains with zero KYC, non-custodial multi-exchange routing, and Monero-shielded untraceable privacy hops.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-background text-foreground antialiased min-h-screen flex flex-col selection:bg-accent selection:text-black">
        {children}
      </body>
    </html>
  );
}
