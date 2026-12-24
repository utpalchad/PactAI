import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/index.jsx';
import { supabase } from '../lib/supabase.js';
import './customer-auth.css';

const CONTENT = {
  reset: { eyebrow: "ACCOUNT RECOVERY", title: <>Choose a new<br /><em>password.</em></>, intro: "Set a new password to return to your event plans.", submit: "Update password", switchPrompt: "Need another reset link?", switchLabel: "Request a link", switchHref: "/customer/forgot-password", image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1800&q=88", imageAlt: "A refined event space prepared for guests", quote: "The details will be right here when you are ready.", note: "THE OCCASION AWAITS" },
  login: { eyebrow: 'WELCOME BACK', title: <>Your next occasion<br /><em>starts here.</em></>, intro: 'Sign in to continue shaping the details, offers and people behind your gathering.', submit: 'Continue to planning', switchPrompt: 'New to PactAI?', switchLabel: 'Create an account', switchHref: '/customer/register', image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1800&q=88', imageAlt: 'An elegant candlelit event table dressed with flowers', quote: '“The most memorable gatherings begin with a considered first detail.”', note: 'YOUR EVENT, BEAUTIFULLY ORCHESTRATED' },
  register: { eyebrow: 'YOUR PACTAI ACCOUNT', title: <>Make room for<br /><em>something wonderful.</em></>, intro: 'Create an account to save your brief and make thoughtful vendor enquiries when the time is right.', submit: 'Create my account', switchPrompt: 'Already have an account?', switchLabel: 'Sign in', switchHref: '/customer/login', image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1800&q=88', imageAlt: 'A couple celebrating at an outdoor wedding', quote: '“There is a particular beauty in bringing people together.”', note: 'A MORE CONSIDERED WAY TO GATHER' },
  forgot: { eyebrow: 'ACCOUNT RECOVERY', title: <>Let’s get you<br /><em>back to the moment.</em></>, intro: 'Enter your email and we will send a secure link to help you return to your plans.', submit: 'Send reset link', switchPrompt: 'Remembered your password?', switchLabel: 'Sign in', switchHref: '/customer/login', image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1800&q=88', imageAlt: 'A refined event space prepared for guests', quote: '“The details will be right here when you are ready.”', note: 'THE OCCASION AWAITS' }
};

const getKind = (pathname) => {
  const path = pathname.replace(/\/+$/, '');
  return path.endsWith('/register') ? 'register' : path.endsWith('/forgot-password') ? 'forgot' : 'login';
};

function PasswordField({ value, onChange, error, isNewPassword }) {
  const [visible, setVisible] = useState(false);
  return <div className="customer-auth__field">
    <label htmlFor="customer-password">Password</label>
    <div className="customer-auth__control customer-auth__control--password">
      <LockKeyhole size={18} aria-hidden="true" />
      <input id="customer-password" name="password" type={visible ? 'text' : 'password'} autoComplete={isNewPassword ? 'new-password' : 'current-password'} value={value || ''} onChange={onChange} aria-invalid={Boolean(error)} aria-describedby={error ? 'customer-password-error' : undefined} required minLength="8" placeholder="Enter your password" />
      <button type="button" className="customer-auth__visibility" onClick={() => setVisible(current => !current)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
    {error && <p id="customer-password-error" className="customer-auth__field-error">{error}</p>}
  </div>;
}

export default function CustomerPortal() {
  const [recovering, setRecovering] = useState(() => new URLSearchParams(window.location.search).get('recovery') === '1' || new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery');
  useEffect(() => {
    if (!supabase) return undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  const kind = recovering ? 'reset' : getKind(window.location.pathname);
  const copy = CONTENT[kind];
  const isRegister = kind === 'register';
  const hasPassword = kind !== 'forgot';
  const isReset = kind === 'reset';
  const [form, setForm] = useState({ full_name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const formId = 'customer-' + kind;
  const headingId = useMemo(() => formId + '-title', [formId]);

  const change = (event) => {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
    setErrors(current => ({ ...current, [name]: undefined }));
    setNotice(null);
  };
  const validate = () => {
    const next = {};
    if (isRegister && !form.full_name.trim()) next.full_name = 'Please add the name we should use for your account.';
    if (!isReset) {
      if (!form.email.trim()) next.email = 'Enter your email address.';
      else if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    }
    if (hasPassword && form.password.length < 8) next.password = 'Use at least 8 characters for your password.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };
  const submit = async (event) => {
    event.preventDefault();
    if (busy || !validate()) return;
    setNotice(null);
    if (!supabase) {
      setNotice({ tone: 'error', title: 'Account services are unavailable.', body: 'Supabase is not configured. Check the VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables in Render.' });
      return;
    }
    setBusy(true);
    try {
      if (isReset) {
        const { error } = await supabase.auth.updateUser({ password: form.password });
        if (error) throw error;
        window.location.assign('/?plan=1');
      } else if (isRegister) {
        const { error } = await supabase.auth.signUp({ email: form.email, password: form.password, options: { data: { full_name: form.full_name, role: 'customer' }, emailRedirectTo: window.location.origin + '/customer/login' } });
        if (error) throw error;
        setNotice({ tone: 'success', title: 'Check your inbox.', body: 'Your account is ready to confirm. Use the link in your email, then return here to sign in.' });
      } else if (kind === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(form.email, { redirectTo: window.location.origin + '/customer/login' });
        if (error) throw error;
        setNotice({ tone: 'success', title: 'Reset link sent.', body: 'If an account uses this email address, a secure password-reset link is on its way.' });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password });
        if (error) throw error;
        window.location.assign('/?plan=1');
      }
    } catch (error) {
      setNotice({ tone: 'error', title: 'We could not complete that request.', body: error.message || 'Something went wrong. Please try again.' });
    } finally { setBusy(false); }
  };

  return <main className="customer-auth">
    <section className="customer-auth__editorial" aria-label="PactAI event planning">
      <img src={import.meta.env.BASE_URL + 'event-photos/' + new URL(copy.image).pathname.slice(1) + '.jpg'} alt={copy.imageAlt} />
      <div className="customer-auth__editorial-overlay" />
      <a className="customer-auth__brand customer-auth__brand--light" href="/" aria-label="PactAI home"><span className="customer-auth__monogram">p.</span><span>pact<span>ai</span></span></a>
      <div className="customer-auth__story"><span className="customer-auth__story-rule" aria-hidden="true" /><p>{copy.quote}</p><small>{copy.note}</small></div>
      <span className="customer-auth__image-index" aria-hidden="true">01 / 03</span>
    </section>
    <section className="customer-auth__panel" aria-labelledby={headingId}>
      <header className="customer-auth__topbar">
        <a className="customer-auth__brand customer-auth__brand--dark" href="/" aria-label="PactAI home"><span className="customer-auth__monogram">p.</span><span>pact<span>ai</span></span></a>
        <a className="customer-auth__home" href="/"><ArrowLeft size={15} aria-hidden="true" /> Back to home</a>
      </header>
      <div className="customer-auth__form-wrap">
        <div className="customer-auth__intro"><span className="customer-auth__eyebrow"><Sparkles size={14} aria-hidden="true" /> {copy.eyebrow}</span><h1 id={headingId}>{copy.title}</h1><p>{copy.intro}</p></div>
        <form className="customer-auth__form" noValidate onSubmit={submit} aria-busy={busy}>
          {isRegister && <div className="customer-auth__field"><label htmlFor="customer-name">Your name</label><div className="customer-auth__control"><Sparkles size={18} aria-hidden="true" /><input id="customer-name" name="full_name" autoComplete="name" value={form.full_name} onChange={change} aria-invalid={Boolean(errors.full_name)} aria-describedby={errors.full_name ? 'customer-name-error' : undefined} required placeholder="How should we address you?" /></div>{errors.full_name && <p id="customer-name-error" className="customer-auth__field-error">{errors.full_name}</p>}</div>}
          {!isReset && <div className="customer-auth__field"><label htmlFor="customer-email">Email address</label><div className="customer-auth__control"><Mail size={18} aria-hidden="true" /><input id="customer-email" name="email" type="email" autoComplete="email" value={form.email} onChange={change} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'customer-email-error' : undefined} required placeholder="you@example.com" /></div>{errors.email && <p id="customer-email-error" className="customer-auth__field-error">{errors.email}</p>}</div>}
          {hasPassword && <PasswordField value={form.password} onChange={change} error={errors.password} isNewPassword={isRegister || isReset} />}
          {kind === 'login' && <a className="customer-auth__recovery" href="/customer/forgot-password">Forgot your password?</a>}
          {notice && <div className={'customer-auth__notice customer-auth__notice--' + notice.tone} role={notice.tone === 'error' ? 'alert' : 'status'}>{notice.tone === 'success' && <CheckCircle2 size={20} aria-hidden="true" />}<div><strong>{notice.title}</strong><span>{notice.body}</span></div></div>}
          <Button type="submit" className="customer-auth__submit" busy={busy}>{busy ? 'One moment…' : copy.submit} {!busy && <ArrowRight size={17} aria-hidden="true" />}</Button>
        </form>
        <p className="customer-auth__switch">{copy.switchPrompt} <a href={copy.switchHref}>{copy.switchLabel} <ArrowRight size={14} aria-hidden="true" /></a></p>
        {isRegister && <p className="customer-auth__privacy">By creating an account, you can save your event brief and contact vendors when you choose. PactAI never sends an enquiry without your action.</p>}
      </div>
      <footer className="customer-auth__footer"><span>PRIVATE BY DESIGN</span><i aria-hidden="true" /><span>EVENTS, BEAUTIFULLY MADE</span></footer>
    </section>
  </main>;
}
