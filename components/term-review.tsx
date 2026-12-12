'use client';

import { useState } from 'react';
import { ArrowRight, ArrowUpRight, FileText } from 'lucide-react';
import type { ConfirmedTerms, Terms } from '../lib/fixture/contracts';
import { defaultTerms, evidence, samplePdf } from '../lib/fixture/evidence';

const numericFields = [
  ['monthlyFee', 'Monthly fee (USD cents)'], ['allowance', 'Included API calls'],
  ['overageRate', 'Overage rate (USD cents per call)'], ['firstDiscount', 'First-invoice discount (USD cents)'],
  ['periods', 'Monthly periods'],
] as const;

export function TermReview({ version, busy, onConfirm, onEdit }: {
  version: ConfirmedTerms | null; busy: boolean; onConfirm: (terms: Terms) => void; onEdit: () => void;
}) {
  const [terms, setTerms] = useState<Terms>(version?.terms ?? { ...defaultTerms, interpretation: 'unresolved' });
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const overrides = numericFields.some(([key]) => terms[key] !== defaultTerms[key]);
  function update(change: Partial<Terms>) {
    onEdit();
    setTerms((current) => ({ ...current, ...change }));
  }
  return <>
    <div className="view-heading"><div><div className="eyebrow">CONTRACT REVIEW</div><h1>Review cited terms</h1><p>Northstar API and Cedar Labs · Synthetic signed order</p></div><span className={version ? 'badge success' : 'badge neutral'}>{version ? 'Confirmed version available' : 'Awaiting confirmation'}</span></div>
    <div className="split">
      <section className="card document"><div className="card-heading"><div><h2><FileText size={18}/> Signed order</h2><p>Synthetic evidence · Page 1 of 1</p></div><a className="text-link" href={samplePdf} target="_blank" rel="noreferrer">Open PDF <ArrowUpRight size={15}/></a></div>
        {Object.values(evidence).map((clause) => <article key={clause.clause}><strong>{clause.clause} · {clause.label}</strong><p>“{clause.excerpt}”</p></article>)}
      </section>
      <section className="card controls"><div className="card-heading"><div><h2>Proposed terms</h2><p>USD · Fixed monthly term · Invoice-wide first-period discount</p></div></div>
        <form onSubmit={(event) => { event.preventDefault(); onConfirm(terms); }}><fieldset disabled={busy}>
          <label>Monthly fee interpretation<select value={terms.interpretation} onChange={(event) => update({ interpretation: event.target.value as Terms['interpretation'] })}><option value="unresolved">Unresolved · “monthly minimum commitment”</option><option value="included">Monthly fee explicitly includes the allowance</option><option value="custom">Custom minimum commitment · unsupported</option></select></label>
          {terms.interpretation !== 'included' && <p className="inline-warning" role="status">{terms.interpretation === 'custom' ? 'A custom minimum commitment blocks verification.' : 'Confirm from clause § 1.1 how the monthly fee combines with included units.'}</p>}
          <div className="input-grid">{numericFields.map(([key, label]) => <label key={key}>{label}<input type="number" required min={key === 'periods' ? 1 : 0} max={key === 'periods' ? 12 : 1000000} step="1" value={missingFields.includes(key) ? '' : terms[key]} onChange={(event) => {
            const value = event.target.value;
            setMissingFields((current) => value === '' ? [...new Set([...current, key])] : current.filter((name) => name !== key));
            update({ [key]: Number(value) });
          }}/></label>)}</div>
          {overrides && <label>Reason for overriding the proposed terms<textarea value={terms.reviewReason} required maxLength={500} onChange={(event) => update({ reviewReason: event.target.value })}/></label>}
          <div className="form-actions"><button type="submit" className="button primary" disabled={busy || terms.interpretation !== 'included'}>{busy ? 'Confirming…' : 'Confirm terms'} <ArrowRight size={16}/></button></div>
        </fieldset></form>
      </section>
    </div>
  </>;
}
