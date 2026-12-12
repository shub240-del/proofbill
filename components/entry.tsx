import Link from 'next/link';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { Brand } from './brand';
import { authConfig } from '../lib/supabase/config';

export function Entry({ kind }: { kind: 'pricing' | 'sign-in' | 'sign-up' }) {
  const pricing = kind === 'pricing';
  const title = pricing ? 'ProofBill pilot' : kind === 'sign-in' ? 'Sign in to ProofBill' : 'Create a ProofBill workspace';
  return <div className="marketing entry-page"><header className="site-header"><Brand/><Link href="/demo">Synthetic demo <ArrowRight size={15}/></Link></header>
    <main className="entry-card card"><span className="icon-box"><ShieldCheck size={22}/></span><h1>{title}</h1>
      {pricing ? <><p>Explore the invoice review workflow while pilot pricing is being finalized.</p><ul className="entry-features"><li><Check size={17}/> Cited contract terms</li><li><Check size={17}/> Independent invoice comparison</li><li><Check size={17}/> Approval history</li></ul></> :
        <p>Account access is a demo preview. Continue into the synthetic workspace to review a sample invoice.</p>}
      <Link className="button primary" href="/demo">Continue to demo <ArrowRight size={16}/></Link>
      {pricing && authConfig() && <Link className="text-link" href="/sign-up">Create a test workspace <ArrowRight size={16}/></Link>}
      {!pricing && <Link className="text-link" href={kind === 'sign-in' ? '/sign-up' : '/sign-in'}>{kind === 'sign-in' ? 'View sign-up preview' : 'View sign-in preview'}</Link>}
    </main></div>;
}
