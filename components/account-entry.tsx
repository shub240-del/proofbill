import Link from 'next/link';
import { Brand } from './brand';
import { signIn, signUp } from '../app/auth/actions';

const messages: Record<string, string> = {
  invalid: 'Check your details and try again. New accounts may need email confirmation.',
  'confirm-email': 'Check your email for the confirmation link before signing in.',
  'invalid-link': 'The link is invalid or expired. Sign in or request a new account confirmation.',
  unavailable: 'Account access is temporarily unavailable.',
};

export function AccountEntry({ mode, state }: { mode: 'sign-in' | 'sign-up'; state?: string }) {
  const signingUp = mode === 'sign-up';
  return <div className="marketing entry-page">
    <header className="site-header"><Brand/><Link href="/demo">Synthetic demo</Link></header>
    <main className="entry-card card">
      <h1>{signingUp ? 'Create a ProofBill test workspace' : 'Sign in to ProofBill'}</h1>
      {state && Object.hasOwn(messages, state) && <p role="status">{messages[state]}</p>}
      <form className="grid w-full gap-3" action={signingUp ? signUp : signIn}>
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
        <label>Password<input name="password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'}
          required minLength={signingUp ? 12 : 1} maxLength={128}/></label>
        {signingUp && <p>Use at least 12 characters.</p>}
        <button className="button primary">{signingUp ? 'Create test account' : 'Sign in'}</button>
      </form>
      <Link className="text-link" href={signingUp ? '/sign-in' : '/sign-up'}>{signingUp ? 'Sign in' : 'Create a test account'}</Link>
    </main>
  </div>;
}
