import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Workspace } from '../../components/workspace';

export const metadata: Metadata = { title: 'Synthetic workspace' };

export default function Demo() {
  return <Suspense fallback={<main className="loading-shell" role="status">Loading synthetic workspace…</main>}><Workspace/></Suspense>;
}
