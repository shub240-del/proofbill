'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Activity, ArrowRight, ArrowUpRight, ChevronRight, ClipboardCheck, CreditCard, FileText, FlaskConical, LayoutDashboard, Plug, Plus, UploadCloud } from 'lucide-react';
import { Brand } from './brand';
import { Invoice } from './invoice';
import { TermReview } from './term-review';
import { fixtureAdapter } from '../lib/fixture/adapter';
import type { ConfirmedTerms, Decision, Selection, Terms, Verification } from '../lib/fixture/contracts';
import { initialRun, initialSelection, initialVersion } from '../lib/fixture/seed';
import { samplePdf } from '../lib/fixture/evidence';
import { explanation, money, periodLabel, signedMoney } from '../lib/fixture/format';

const nav = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'contracts', label: 'Contracts', icon: FileText },
  { id: 'invoice', label: 'Invoice review', icon: ClipboardCheck },
  { id: 'history', label: 'Approval history', icon: Activity },
  { id: 'stripe', label: 'Vendor Stripe', icon: Plug },
  { id: 'billing', label: 'ProofBill billing', icon: CreditCard },
] as const;
type View = typeof nav[number]['id'] | 'upload' | 'terms';

type State = {
  hasDocument: boolean; version: ConfirmedTerms | null; selection: Selection;
  run: Verification | null; decisions: Decision[];
};
const seed: State = { hasDocument: true, version: initialVersion, selection: initialSelection, run: initialRun, decisions: [
  { id: initialRun.id, status: 'blocked', actor: 'Demo reviewer', createdAt: initialRun.reviewedAt, run: initialRun },
] };
const storageKey = 'proofbill.synthetic.phase1.v2';
const demoLink = (view: View) => '/demo?view=' + view;

export function Workspace() {
  const requestedView = useSearchParams().get('view');
  const view = nav.find((item) => item.id === requestedView)?.id ??
    (requestedView === 'terms' || requestedView === 'upload' ? requestedView : 'invoice');
  const router = useRouter();
  const [state, setState] = useState<State>(seed);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selectedDocument, setSelectedDocument] = useState<File | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        const restored: State = JSON.parse(saved);
        if (typeof restored.hasDocument === 'boolean' && Array.isArray(restored.decisions)) setState(restored);
      }
    } catch {
      // The fixture stays available when browser storage is disabled.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Session persistence is optional. */ }
  }, [state, ready]);

  function go(next: View) {
    router.push(demoLink(next));
  }

  async function runTask(task: string, work: () => Promise<void>, failure: string) {
    if (busy) return;
    setBusy(task);
    setMessage('');
    setError('');
    try {
      await work();
    } catch {
      setError(failure);
    } finally {
      setBusy('');
    }
  }

  async function loadDocument() {
    await runTask('load', async () => {
      if (selectedDocument) {
        if (selectedDocument.type !== 'application/pdf' || selectedDocument.size > 25_000) throw new Error('PDF rejected');
        const response = await fetch('/synthetic-order.pdf');
        if (!response.ok) throw new Error('Sample unavailable');
        const source = new Uint8Array(await response.arrayBuffer());
        const file = new Uint8Array(await selectedDocument.arrayBuffer());
        if (file.length !== source.length || !file.every((byte, index) => byte === source[index])) throw new Error('Different PDF');
      }
      setState((current) => ({ ...current, hasDocument: true, version: null, run: null, selection: initialSelection }));
      setSelectedDocument(null);
      go('terms');
    }, 'Choose the exact synthetic PDF linked below, or use the built-in sample. Files stay in this browser.');
  }

  async function confirm(terms: Terms) {
    if (terms.reviewReason.length > 500 || (!terms.reviewReason.trim() && (['monthlyFee','allowance','overageRate','firstDiscount','periods'] as const).some((key) => terms[key] !== initialVersion.terms[key]))) {
      setError('Enter a reason for overriding the proposed terms.');
      return;
    }
    await runTask('confirm', async () => {
      const version = await fixtureAdapter.confirm(terms);
      setState((current) => ({ ...current, version, run: null }));
      setMessage('Terms confirmed. Run verification to compare the draft.');
      go('invoice');
    }, 'Terms could not be confirmed. Check the highlighted interpretation and numeric fields.');
  }

  async function verify() {
    if (!state.version) return;
    const version = state.version;
    if (state.selection.period > version.terms.periods) {
      setError('Choose a billing period within the confirmed term.');
      return;
    }
    await runTask('verify', async () => {
      const run = await fixtureAdapter.verify(version, state.selection);
      setState((current) => {
        const decisions = run.status === 'match' ? current.decisions : [
          { id: run.id, status: 'blocked' as const, actor: 'Demo reviewer' as const, createdAt: run.reviewedAt, run },
          ...current.decisions.filter((decision) => decision.id !== run.id || decision.status !== 'blocked'),
        ];
        return { ...current, run, decisions };
      });
      setMessage(run.status === 'match' ? 'Verification complete. The demo invoice is ready for approval.' : 'Verification complete. Approval is blocked.');
    }, 'The synthetic draft could not be retrieved. Choose a supported draft and retry.');
  }

  async function approve() {
    if (!state.run || !state.version) return;
    const { version, selection, run } = state;
    await runTask('approve', async () => {
      const approval = await fixtureAdapter.approve(version, selection, run);
      setState((current) => ({ ...current, decisions: [approval, ...current.decisions.filter((decision) => decision.id !== approval.id || decision.status !== 'approved')] }));
      setMessage('Demo approval recorded in approval history.');
    }, 'The current comparison could not be approved. Run verification again.');
  }

  function updateSelection(selection: Selection) {
    setError('');
    setMessage('');
    setState((current) => ({ ...current, selection, run: null }));
  }

  const approval = state.decisions.find((item) => item.id === state.run?.id && item.status === 'approved');
  const active = view === 'upload' || view === 'terms' ? 'contracts' : view;
  const label = nav.find((item) => item.id === active)?.label;
  return <div className="workspace">
    <a href="#workspace-main" className="skip-link">Skip to content</a>
    <aside className="sidebar">
      <Brand/>
      <div className="workspace-name"><span className="workspace-avatar" aria-hidden>N</span><div><strong>Northstar API</strong><small>Sample workspace</small></div></div>
      <nav aria-label="Workspace"><span className="nav-label">WORKSPACE</span>{nav.map(({ id, label: name, icon: Icon }, index) => <div key={id}>
        {index === 4 && <span className="nav-label settings-label">SETTINGS</span>}
        <Link className={active === id ? 'nav-link active' : 'nav-link'} aria-current={active === id ? 'page' : undefined} href={demoLink(id)} onClick={() => { setError(''); setMessage(''); }}><Icon size={18} aria-hidden/>{name}</Link>
      </div>)}</nav>
      <div className="sidebar-foot"><span className="avatar" aria-hidden>DR</span><div><strong>Demo reviewer</strong><small>Synthetic access</small></div></div>
    </aside>
    <div className="workspace-body">
      <header className="workspace-top"><div className="breadcrumb"><span>Workspace</span><ChevronRight size={14}/><strong>{label}</strong></div><span className="badge demo-badge"><FlaskConical size={15}/> Synthetic demo</span></header>
      <main id="workspace-main" tabIndex={-1} className="workspace-main" aria-busy={!ready || !!busy}>
        <div className="demo-note"><FlaskConical size={16} aria-hidden/><span>Sample data only. This workspace makes zero Stripe calls and accepts only the synthetic order.</span><Link href={demoLink('upload')} className="text-link"><Plus size={15}/> New review</Link></div>
        {error && <div className="notice danger" role="alert"><strong>{error}</strong></div>}
        <p className={message ? 'transient-message' : 'sr-only'} role="status">{message || (busy ? 'Working…' : '')}</p>
        {view === 'invoice' && <Invoice run={state.run} version={state.version} selection={state.selection} busy={busy || (!ready ? 'loading' : '')} approval={approval} onChange={updateSelection} onRun={verify} onApprove={approve}/>}
        {view === 'terms' && (state.hasDocument ? <TermReview version={state.version} busy={!!busy} onConfirm={confirm} onEdit={() => {
          setState((current) => current.version || current.run ? { ...current, version: null, run: null } : current);
          setError('');
          setMessage('');
        }}/> : <Empty title="No document to review" text="Load the synthetic signed order to see its proposed terms." href={demoLink('upload')} action="Load sample PDF"/>)}
        {view === 'upload' && <>
          <Heading eyebrow="CONTRACT INTAKE" title="Upload a contract" text="Start a review with the sample signed order."/>
          <section className="card upload-card">
            <span className="icon-box"><UploadCloud size={25}/></span><h2>Load the synthetic PDF</h2>
            <p>Use the built-in order or select an identical downloaded copy. The file is checked in your browser.</p>
            <form onSubmit={(event) => { event.preventDefault(); void loadDocument(); }}>
              <label>Choose the sample PDF<input type="file" accept="application/pdf,.pdf" onChange={(event) => { setSelectedDocument(event.target.files?.[0] ?? null); setError(''); }} disabled={!!busy}/></label>
              <div className="upload-actions"><button className="button primary" disabled={!!busy}>{busy ? 'Loading sample…' : selectedDocument ? 'Load selected PDF' : 'Use built-in sample'} <ArrowRight size={16}/></button><a href={samplePdf} className="text-link" target="_blank" rel="noreferrer">Open sample PDF <ArrowUpRight size={14}/></a></div>
            </form>
          </section>
        </>}
        {view === 'dashboard' && <>
          <Heading eyebrow="WORKSPACE OVERVIEW" title="Billing review" text="Review terms and reconcile synthetic Stripe invoices."/>
          <section className="card dashboard-card"><div className="card-heading"><div><h2>Current review</h2><p>Northstar API · Cedar Labs</p></div><span className={state.run?.status === 'mismatch' ? 'badge danger' : 'badge neutral'}>{approval ? 'Approved' : state.run?.status === 'match' ? 'Ready for approval' : state.run ? 'Approval blocked' : 'In progress'}</span></div>
          <div className="dashboard-body"><strong>{state.run ? signedMoney(state.run.delta) : 'Awaiting verification'}</strong><p>{state.run ? periodLabel(state.run.selection.period) + ' · Pre-tax difference' : 'Confirm the contract and run a draft comparison.'}</p><Link className="button primary" href={demoLink('invoice')}>Open invoice review <ArrowRight size={16}/></Link></div></section>
        </>}
        {view === 'contracts' && <>
          <Heading eyebrow="CONTRACTS" title="Signed orders" text="Review source documents and confirmed term versions."/>
          {state.hasDocument ? <section className="card contract-row"><span className="icon-box"><FileText size={22}/></span><div><h2>Northstar API order form</h2><p>Cedar Labs · Signed Dec 15, 2025 · Synthetic PDF</p></div><span className={state.version ? 'badge success' : 'badge neutral'}>{state.version ? 'Terms confirmed' : 'Needs review'}</span><Link className="text-link" href={demoLink('terms')}>Review <ArrowRight size={16}/></Link></section> : <Empty title="No contracts yet" text="Load a synthetic order to start a review." href={demoLink('upload')} action="Load sample PDF"/>}
        </>}
        {view === 'history' && <>
          <Heading eyebrow="AUDIT HISTORY" title="Approval history" text="Synthetic decisions and the exact draft amounts reviewed in this browser tab."/>
          {state.decisions.length ? <section className="card history-card" aria-label="Recorded decisions">
            {state.decisions.map((decision) => <details key={decision.status + decision.id}>
              <summary><div><strong>Northstar API · {periodLabel(decision.run.selection.period)}</strong><small>{decision.actor} · {new Date(decision.createdAt).toISOString().slice(0, 10)} UTC</small></div><span className={decision.status === 'approved' ? 'badge success' : 'badge danger'}>{decision.status === 'approved' ? 'Approved' : 'Blocked'}</span><ChevronRight size={17}/></summary>
              <div className="line-evidence"><p>{explanation(decision.run)}</p><p>Expected {money(decision.run.expectedTotal)} · Stripe draft {money(decision.run.observedTotal)} · Difference {signedMoney(decision.run.delta)}</p><p>Confirmed terms version <code>{decision.run.termsId}</code></p>{decision.run.confirmedTerms.terms.reviewReason && <p>Reviewer override: {decision.run.confirmedTerms.terms.reviewReason}</p>}<a className="text-link" href={samplePdf} target="_blank" rel="noreferrer">Read the synthetic signed order <ArrowUpRight size={14}/></a></div>
            </details>)}
          </section> : <Empty title="No decisions yet" text="Run a comparison to record a blocked review or approve a matching draft." href={demoLink('invoice')} action="Open invoice review"/>}
        </>}
        {view === 'stripe' && <>
          <Heading eyebrow="VENDOR INTEGRATION" title="Vendor Stripe" text="Review the vendor-side connection and draft capabilities."/>
          <section className="card settings-card"><span className="icon-box"><Plug size={23}/></span><h2>Synthetic draft adapter</h2><p>Review fixtures for USD monthly drafts using whole usage units and cent-denominated rates. Tax, customer balance and payable amounts are displayed separately.</p><p>Connection setup, real previews, draft finalization and invoice sending are unavailable in this phase.</p><Link className="button secondary" href={demoLink('invoice')}>Review synthetic draft <ArrowRight size={16}/></Link></section>
        </>}
        {view === 'billing' && <>
          <Heading eyebrow="WORKSPACE SUBSCRIPTION" title="ProofBill billing" text="Subscription settings for using ProofBill."/>
          <section className="card settings-card"><span className="icon-box"><CreditCard size={23}/></span><h2>Synthetic workspace access</h2><p>ProofBill’s subscription is separate from the vendor’s Stripe workspace. Checkout and the customer portal are unavailable in the demo.</p><Link className="button secondary" href="/pricing">View pilot pricing <ArrowRight size={16}/></Link></section>
        </>}
      </main>
    </div>
  </div>;
}

function Heading({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return <div className="view-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{text}</p></div></div>;
}
function Empty({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return <section className="empty card"><h2>{title}</h2><p>{text}</p><Link href={href} className="button secondary">{action} <ArrowRight size={16}/></Link></section>;
}
