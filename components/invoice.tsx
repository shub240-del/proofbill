'use client';

import Link from 'next/link';
import { AlertTriangle, ArrowRight, ArrowUpRight, CheckCircle2, ChevronDown, CircleDollarSign, FileText, Fingerprint, LockKeyhole, RefreshCw } from 'lucide-react';
import type { ConfirmedTerms, Decision, Selection, Verification } from '../lib/fixture/contracts';
import { evidence, samplePdf } from '../lib/fixture/evidence';
import { explanation, money, periodLabel, signedMoney, units } from '../lib/fixture/format';

export function Invoice({ run, version, selection, busy, approval, onChange, onRun, onApprove }: {
  run: Verification | null; version: ConfirmedTerms | null; selection: Selection; busy: string;
  approval?: Decision; onChange: (selection: Selection) => void; onRun: () => void; onApprove: () => void;
}) {
  const matched = run?.status === 'match';
  const blocked = run && !matched;
  const status = approval ? 'Approved in ProofBill' : matched ? 'Ready for approval' : blocked ? 'Approval blocked' : 'Verification needed';
  const tone = approval || matched ? 'success' : blocked ? 'danger' : 'neutral';
  const StatusIcon = matched ? CheckCircle2 : AlertTriangle;

  return <>
    <div className="view-heading invoice-heading">
      <div><div className="eyebrow">INVOICE REVIEW</div><h1>Northstar API</h1><p>Signed order form <span>·</span> Cedar Labs <span>·</span> Synthetic invoice</p></div>
      <span className={'badge ' + tone}><span className="dot"/>{status}</span>
    </div>
    <div className="invoice-toolbar">
      <div className="period-chip"><span className="mono">{run?.observed.id ?? 'Sample draft'}</span><span className="separator"/>{periodLabel(selection.period)}<span className="separator"/><strong>USD</strong><span className="badge neutral">Draft</span></div>
      <Link className="text-link" href="/demo?view=terms"><FileText size={15}/> Contract terms <ArrowUpRight size={14}/></Link>
    </div>
    {run ? <>
      <div className="metrics" role="group" aria-label="Pre-tax invoice totals">
        <Metric label="Expected total" amount={money(run.expectedTotal)} note="Confirmed contract + usage" icon={<Fingerprint size={17}/>}/>
        <Metric label="Stripe draft total" amount={money(run.observedTotal)} note="Simulated pre-tax snapshot" icon={<CircleDollarSign size={17}/>}/>
        <Metric label="Difference" amount={signedMoney(run.delta)} note="Stripe minus expected" icon={matched ? <CheckCircle2 size={17}/> : <AlertTriangle size={17}/>} tone={run.delta !== 0 ? 'danger' : ''}/>
      </div>
      <div className={'notice ' + tone} role="status">
        <StatusIcon size={20} aria-hidden/><div><strong>{approval ? 'Approval recorded' : run.status === 'mismatch' ? 'The draft disagrees with the contract' : run.status === 'expired' ? 'Snapshot expired' : run.status === 'unsupported' ? 'Unsupported adjustment' : 'The draft matches the confirmed terms'}</strong><p>{explanation(run)}</p>{run.status === 'mismatch' && <a className="text-link notice-action" href="#draft-settings">Adjust synthetic draft <ArrowRight size={14}/></a>}</div>
      </div>
      <section className="card invoice-table" aria-labelledby="line-items-title">
        <div className="card-heading"><div><h2 id="line-items-title">Line-item reconciliation</h2><p>Expand a line to see its calculation and contract evidence.</p></div><span className="badge neutral">Pre-tax · USD</span></div>
        <div className="line-grid table-labels" aria-hidden><span>LINE ITEM</span><span>EXPECTED</span><span>STRIPE DRAFT</span><span>DIFFERENCE</span></div>
        {run.expected.map((line) => {
          const observed = run.observed.lines.find((candidate) => candidate.id === line.id)!;
          const delta = observed.cents - line.cents;
          const clause = evidence[line.clause];
          const terms = version!.terms;
          const calc = line.id === 'fee' ? `${money(terms.monthlyFee)} per month` : line.id === 'discount' ?
            (run.selection.period === 1 ? `${money(terms.firstDiscount)} once, on the first invoice` : 'First-invoice discount has expired for this period') :
            `${units(run.selection.units)} calls − ${units(terms.allowance)} included = ${units(Math.max(0, run.selection.units - terms.allowance))} billable calls × ${money(terms.overageRate)}`;
          return <details className="invoice-line" key={line.id}>
            <summary className="line-grid"><span className="line-name"><ChevronDown size={16} aria-hidden/><span>{line.label}<small>{clause.clause} · Page {clause.page}</small></span></span>
              <span><span className="mobile-value-label">Expected</span>{money(line.cents)}</span><span><span className="mobile-value-label">Stripe draft</span>{money(observed.cents)}</span><strong className={delta ? 'danger-text' : 'muted'}><span className="mobile-value-label">Difference</span>{signedMoney(delta)}</strong>
            </summary>
            <div className="line-evidence"><p><strong>Expected calculation</strong> <span>{calc}</span></p>{line.id === 'overage' && <p><strong>Synthetic Stripe rate</strong> <span>{money(run.selection.stripeRate)} per additional call</span></p>}<blockquote>“{clause.excerpt}”</blockquote><a className="text-link" href={samplePdf} target="_blank" rel="noreferrer">Read {clause.clause} on PDF page {clause.page} <ArrowUpRight size={14}/></a></div>
          </details>;
        })}
        <div className="line-grid line-total"><strong>Pre-tax total</strong><strong>{money(run.expectedTotal)}</strong><strong>{money(run.observedTotal)}</strong><strong className={run.delta ? 'danger-text' : 'muted'}>{signedMoney(run.delta)}</strong></div>
        <dl className="accounting"><div><dt>Draft tax</dt><dd>{money(run.observed.tax)}</dd></div><div><dt>Customer balance applied</dt><dd>{money(run.observed.balance)}</dd></div><div><dt>Draft amount payable</dt><dd>{money(run.observed.payable)}</dd></div></dl>
      </section>
    </> : <div className="card empty"><span className="icon-box"><RefreshCw size={22}/></span><h2>{version ? 'Run verification with the current inputs' : 'Confirm the contract first'}</h2><p>{version ? 'Changing the period, usage, or proposed rate invalidates the last result.' : 'Review the PDF evidence and confirm the terms before comparing drafts.'}</p>{!version && <Link className="button secondary" href="/demo?view=terms">Review contract terms <ArrowRight size={16}/></Link>}</div>}

    <section id="draft-settings" className="card controls" aria-labelledby="draft-title">
      <div className="card-heading"><div><h2 id="draft-title">Synthetic Stripe draft</h2><p>Choose the inputs for the next verification. Vendor settings are simulated.</p></div></div>
      <form onSubmit={(event) => { event.preventDefault(); onRun(); }}>
        <fieldset disabled={!!busy}>
          <div className="input-grid">
            <label>Proposed overage rate<select value={selection.stripeRate} onChange={(event) => onChange({ ...selection, stripeRate: event.target.value === '2' ? 2 : 20 })}><option value={20}>$0.20 / call · rate mismatch</option><option value={2}>$0.02 / call · contract rate</option></select></label>
            <label>Billing period<select value={selection.period} onChange={(event) => onChange({ ...selection, period: Number(event.target.value) })}>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>Month {index + 1} · {periodLabel(index + 1)}</option>)}</select></label>
            <label>Usage snapshot<select value={selection.units} onChange={(event) => onChange({ ...selection, units: Number(event.target.value) })}><option value={15000}>15,000 calls</option><option value={10000}>10,000 calls</option><option value={10001}>10,001 calls</option><option value={0}>0 calls</option></select></label>
            <label>Draft scenario<select value={selection.scenario} onChange={(event) => onChange({ ...selection, scenario: event.target.value as Selection['scenario'] })}><option value="draft">Supported draft</option><option value="expired">Expired snapshot</option><option value="unsupported">Unsupported tax</option><option value="error">Draft retrieval error</option></select></label>
          </div>
          <div className="form-actions"><button className="button secondary" type="submit" disabled={!version || !!busy}><RefreshCw size={16}/>{busy === 'verify' ? 'Verifying…' : 'Run verification'}</button></div>
        </fieldset>
      </form>
    </section>
    <section className="approval-panel card" aria-label="ProofBill approval">
      <div className="approval-info"><span className="icon-box"><LockKeyhole size={19}/></span><div><h2>ProofBill approval</h2><p>Approval records a demo decision. Stripe finalization and sending are unavailable in this phase.</p></div></div>
      <button className="button primary" type="button" disabled={!matched || !!approval || !!busy} onClick={onApprove}>{busy === 'approve' ? 'Approving…' : approval ? 'Approved in ProofBill' : 'Approve in ProofBill'} <ArrowRight size={16}/></button>
    </section>
  </>;
}

function Metric({ label, amount, note, icon, tone }: { label: string; amount: string; note: string; icon: React.ReactNode; tone?: string }) {
  return <div className={'metric ' + (tone === 'danger' ? 'metric-danger' : '')}><div className="metric-label"><span>{label}</span><span className="metric-icon" aria-hidden>{icon}</span></div><strong>{amount}</strong><small>{note}</small></div>;
}
