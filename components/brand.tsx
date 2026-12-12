import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export function Brand() {
  return <Link className="brand" href="/"><span className="brand-icon"><ShieldCheck size={22} strokeWidth={2.15} aria-hidden /></span>ProofBill<span className="brand-period">.</span></Link>;
}
