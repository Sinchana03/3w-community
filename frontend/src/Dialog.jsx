import { useEffect, useRef, useState } from 'react';
import { X, LogIn, UserRound, LogOut } from 'lucide-react';
import { api } from './api';

export function CommunityDialog({ mode, setMode, user, onAuthenticated, onLogout }) {
  const ref = useRef(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState({ username: '', email: '', password: '' });
  useEffect(() => {
    const dialog = ref.current;
    if (mode && !dialog.open) dialog.showModal();
    if (!mode && dialog.open) dialog.close();
  }, [mode]);
  useEffect(() => {
    setError('');
    setFields({ username: '', email: '', password: '' });
  }, [mode]);
  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await api('/api/auth/' + mode, { method: 'POST', body: fields });
      onAuthenticated(result);
      setMode(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const change = event => setFields({ ...fields, [event.target.name]: event.target.value });
  return (
    <dialog ref={ref} className="dialog" onClose={() => setMode(null)} onClick={event => {
      if (event.target === ref.current) setMode(null);
    }}>
      <div className="dialog-content">
        <button className="icon-button close-dialog" aria-label="Close dialog" onClick={() => setMode(null)}><X size={20} /></button>
        {mode === 'account' && user ? (
          <>
            <div className="dialog-symbol"><UserRound size={24} /></div>
            <h2>Your account</h2>
            <p className="muted">{user.username}</p>
            <p className="muted">{user.email}</p>
            <button className="button secondary full" onClick={() => { onLogout(); setMode(null); }}><LogOut size={17} /> Log out</button>
          </>
        ) : (
          <>
            <div className="dialog-symbol"><LogIn size={24} /></div>
            <h2>{mode === 'signup' ? 'Join the community' : 'Welcome back'}</h2>
            <p className="muted">{mode === 'signup' ? 'Create an account to share with the community.' : 'Log in to post, like and join conversations.'}</p>
            <form onSubmit={submit} className="auth-form">
              {mode === 'signup' && <label>Username<input name="username" value={fields.username} onChange={change} required minLength={3} maxLength={24} pattern="[a-zA-Z0-9_]+" autoComplete="username" placeholder="e.g. alex_w" /></label>}
              <label>Email address<input name="email" type="email" value={fields.email} onChange={change} required maxLength={254} autoComplete="email" placeholder="you@example.com" /></label>
              <label>Password<input name="password" type="password" value={fields.password} onChange={change} required minLength={8} maxLength={72} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder="At least 8 characters" /></label>
              {error && <p role="alert" className="error">{error}</p>}
              <button className="button primary full" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Log in'}</button>
            </form>
            <p className="dialog-switch">{mode === 'signup' ? 'Already a member?' : 'New to 3W Community?'}{' '}
              <button className="text-button" onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')} disabled={busy}>{mode === 'signup' ? 'Log in' : 'Sign up'}</button>
            </p>
          </>
        )}
      </div>
    </dialog>
  );
}
