import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Check, FileCheck2, ListChecks, ShieldCheck } from 'lucide-react';
import { Brand } from '../components/brand';

export default function Landing() {
  return <div className="marketing">
    <header className="site-header"><Brand/><nav aria-label="Main"><Link href="#workflow">How it works</Link><Link href="/pricing">Pricing</Link><Link href="/sign-in">Sign in</Link><Link className="button primary" href="/demo">Open demo <ArrowUpRight size={15}/></Link></nav></header>
    <main>
      <section className="hero">
        <span className="eyebrow"><span className="dot"/> CONTRACT-BACKED BILLING CONTROL</span>
        <h1>Verify Stripe invoices<br className="desktop-break"/> against signed contracts</h1>
        <p>Catch incorrect rates, missing discounts and other billing discrepancies before a draft reaches your customer.</p>
        <div className="flex flex-wrap justify-center gap-3"><Link className="button primary large" href="/demo">Try the invoice review <ArrowRight size={17}/></Link><Link className="button secondary large" href="#workflow">See how it works</Link></div>
      </section>
      <section className="hero-demo" aria-label="Synthetic invoice review preview">
        <div className="preview-top"><span className="preview-dots" aria-hidden><i/><i/><i/></span><span>ProofBill / Invoice review</span><span className="badge neutral">Synthetic demo</span></div>
        <div className="preview-body">
          <div className="view-heading"><div><div className="eyebrow">INVOICE REVIEW</div><h2>Northstar API · January invoice</h2><p>Jan 1 – Jan 31, 2026 · USD · Draft</p></div><span className="badge danger"><span className="dot"/> Approval blocked</span></div>
          <div className="metrics"><Metric label="Expected total" amount="$500.00" note="From the signed contract"/><Metric label="Stripe draft total" amount="$1,400.00" note="Simulated pre-tax amount"/><Metric label="Difference" amount="+$900.00" note="Stripe minus expected" danger/></div>
          <div className="preview-line"><span><FileCheck2 size={19}/> API usage overage</span><span>Clause § 1.2</span><strong>Expected $0.02 / call</strong><strong className="danger-text">Draft $0.20 / call</strong></div>
        </div>
      </section>
      <section className="marketing-workflow" id="workflow"><h2>From contract to decision</h2><div className="feature-grid">
        <article><FileCheck2/><h3>Confirm the contract terms</h3><p>Review the fee, usage allowance and discount beside their source clauses.</p></article>
        <article><ListChecks/><h3>Compare the invoice lines</h3><p>Calculate the expected invoice independently from confirmed terms and usage.</p></article>
        <article><ShieldCheck/><h3>Record a review decision</h3><p>See what blocked approval or record an approval with its evidence.</p></article>
      </div><p className="muted flex flex-wrap justify-center items-center gap-2"><Check size={16}/> V1 scope · USD monthly drafts, whole usage units and cent-denominated rates</p></section>
    </main>
    <footer className="site-footer"><Brand/><Link href="/pricing">Pricing</Link></footer>
  </div>;
}

function Metric({ label, amount, note, danger = false }: { label: string; amount: string; note: string; danger?: boolean }) {
  return <div className={danger ? 'metric metric-danger' : 'metric'}><span>{label}</span><strong>{amount}</strong><small>{note}</small></div>;
}
