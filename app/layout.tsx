import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'ProofBill · Contract-backed invoice review', template: '%s · ProofBill' },
  description: 'Verify Stripe invoices against signed contracts before approval.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
