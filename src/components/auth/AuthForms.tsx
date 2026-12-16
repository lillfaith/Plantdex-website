'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuthModeParam } from '@/components/auth/useReturnTo';
import { returnLabel } from '@/lib/return-to';
import { getCatalogueEntry } from '@/lib/catalogue';
import { isUnconfirmedEmailError, UNCONFIRMED_SIGN_IN_MESSAGE } from '@/lib/pending-confirmation';
import { useAuth } from '@/state/AuthProvider';
import { useEmailCooldown } from './useEmailCooldown';
import { track } from '@/lib/analytics';

/**
 * Sign in / sign up. Two small forms rather than one with a mode toggle, so each can state
 * plainly what it does — this is the front door to a real account, not a card detail.
 */

const fieldClass =
  'mt-1 min-h-11 w-full scroll-my-24 rounded-lg border border-violet-600 bg-plum-700/70 px-3 text-sm text-violet-100';
const submitClass =
  'min-h-11 w-full rounded-full bg-gold-500 px-5 text-sm font-bold text-violet-deep hover:bg-gold-400 disabled:opacity-60';

const NATIVE = process.env.NEXT_PUBLIC_NATIVE_WRAPPER === 'on';
const LINKS_OPEN_APP = NATIVE && process.env.NEXT_PUBLIC_EMAIL_LINK_SCHEME === 'on';

/** Moves focus to an element when it first appears, so a status change is announced and in view. */
function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: false });
  }, []);
  return ref;
}

export function SignUpForm({
  returnTo,
  onSwitchToSignIn,
}: { returnTo?: string | null; onSwitchToSignIn?: () => void } = {}) {
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'sent' | 'done'>('idle');
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A synchronous guard: two taps in one frame both read `status` as 'idle' before either re-render.
  const submitting = useRef(false);

  const onSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (submitting.current) return;
      submitting.current = true;
      setStatus('saving');
      setError(null);
      track('signup_started');
      const result = await signUp(email, password, returnTo);
      submitting.current = false;
      if (result.error) {
        setError(result.error);
        setStatus('idle');
        return;
      }
      if (result.rateLimited) {
        setStatus('idle');
        return;
      }
      // Which of these is right depends on the project's "Confirm email" setting, so it is
      // read from the response rather than assumed. Saying "check your email" when no mail
      // was sent leaves someone waiting for a message that will never arrive.
      // Completed means the account exists — whether or not a confirmation mail is still
      // pending. Firing this on form submit instead would count every failed attempt.
      track('signup_completed');
      setConfirmationSent(Boolean(result.signedInUnconfirmed));
      setStatus(result.needsConfirmation ? 'sent' : 'done');
    },
    [email, password, signUp, returnTo],
  );

  if (status === 'sent') {
    return (
      <SentNotice email={email} returnTo={returnTo} onSwitchToSignIn={onSwitchToSignIn} />
    );
  }

  if (status === 'done') {
    // The account page swaps this whole form out the moment `onAuthStateChange` fires, so
    // this is a brief acknowledgement rather than a screen anyone reads for long.
    return (
      <p role="status" className="text-sm text-violet-200">
        Account created. Signing you in…
        {confirmationSent && ' We also sent a confirmation link to your email. You can keep using Plantdex now.'}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block">
        <span className="text-xs font-semibold text-violet-200">Email</span>
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={fieldClass}
        />
      </label>
      <label className="block">
        <span className="text-xs font-semibold text-violet-200">Password</span>
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={fieldClass}
        />
      </label>
      {error && <p role="alert" className="text-sm text-stat-temp">{error}</p>}
      <button type="submit" disabled={status === 'saving'} className={submitClass}>
        {status === 'saving' ? 'Creating account…' : returnTo ? 'Start collecting' : 'Create account'}
      </button>
    </form>
  );
}

/**
 * After a sign-up that needs a confirmation email. Says only what can be carried:
 *  - web: the link returns to this site and, when the project's redirect allow-list permits the
 *    query string, to the page the player started from; otherwise they land signed in on the
 *    account page and can sign in with the same details.
 *  - native app: the link opens in the phone's browser, not the app (the app's own origin is not
 *    a web address), so the honest instruction is to come back and sign in.
 * Never claims an email arrived or that an account is ready.
 */
function SentNotice({
  email,
  returnTo,
  onSwitchToSignIn,
}: {
  email: string;
  returnTo?: string | null;
  onSwitchToSignIn?: () => void;
}) {
  const ref = useFocusOnMount<HTMLDivElement>();
  const where = returnLabel(returnTo);
  const { resendConfirmation } = useAuth();
  const [resend, setResend] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [resendError, setResendError] = useState<string | null>(null);
  // The sign-up that just happened started the cooldown, so the first resend is offered after the minute.
  const wait = useEmailCooldown('confirm', email);
  return (
    <div ref={ref} tabIndex={-1} role="status" className="space-y-3 text-sm text-violet-200 outline-none">
      <p>
        Check <span className="font-semibold text-gold-300">{email}</span> for a link to confirm your
        account.
      </p>
      <p className="text-xs text-violet-300">
        {LINKS_OPEN_APP
          ? 'Tap the link in the email. It opens PlantDex and confirms your account; if iPhone asks to open PlantDex, say yes.'
          : NATIVE
          ? 'The link opens in your browser. When it says you are confirmed, come back to this app and sign in with the same email and password.'
          : where
            ? `The link brings you back here${returnTo ? ` and on to ${where}` : ''}. If it opens on a different device or browser, sign in with the same email and password instead.`
            : 'The link brings you back here. If it opens on a different device or browser, sign in with the same email and password instead.'}
      </p>
      <div>
        <button
          type="button"
          disabled={resend === 'sending' || wait > 0}
          onClick={async () => {
            setResend('sending');
            setResendError(null);
            const result = await resendConfirmation(email);
            setResend(result.error || result.rateLimited ? 'idle' : 'sent');
            if (result.error) setResendError(result.error);
          }}
          className="min-h-11 text-sm font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300 disabled:opacity-60 disabled:no-underline"
        >
          {wait > 0 ? `Resend available in ${wait}s` : resend === 'sent' ? 'Sent again. Check your email.' : 'Resend the link'}
        </button>
        {resendError && <p role="alert" className="text-sm text-stat-temp">{resendError}</p>}
      </div>
      {onSwitchToSignIn && (
        <button
          type="button"
          onClick={onSwitchToSignIn}
          className="min-h-11 rounded-full border border-violet-500 px-5 text-sm font-semibold text-violet-100 hover:bg-plum-600"
        >
          I have confirmed. Sign in
        </button>
      )}
    </div>
  );
}

export function SignInForm({ onForgotPassword }: { onForgotPassword: () => void }) {
  const { signIn, resendConfirmation } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [resent, setResent] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const resendWait = useEmailCooldown('confirm', email);

  const onSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      setSaving(true);
      setError(null);
      const result = await signIn(email, password);
      setSaving(false);
      const notConfirmed = isUnconfirmedEmailError(result.error);
      setUnconfirmed(notConfirmed);
      setResent('idle');
      if (result.error) setError(notConfirmed ? UNCONFIRMED_SIGN_IN_MESSAGE : result.error);
      else track('login_completed');
    },
    [email, password, signIn],
  );

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block">
        <span className="text-xs font-semibold text-violet-200">Email</span>
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={fieldClass}
        />
      </label>
      <label className="block">
        <span className="text-xs font-semibold text-violet-200">Password</span>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={fieldClass}
        />
      </label>
      {error && <p role="alert" className="text-sm text-stat-temp">{error}</p>}
      {unconfirmed && (
        <button
          type="button"
          disabled={resent === 'sending' || !email || resendWait > 0}
          onClick={async () => {
            setResent('sending');
            const result = await resendConfirmation(email);
            setResent(result.error || result.rateLimited ? 'failed' : 'sent');
            if (result.error) setError(result.error);
          }}
          className="min-h-11 text-sm font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300 disabled:opacity-60"
        >
          {resendWait > 0
            ? `${resent === 'sent' ? 'Link sent. ' : ''}Resend available in ${resendWait}s`
            : resent === 'failed'
              ? 'Could not send. Try again.'
              : 'Resend the link'}
        </button>
      )}
      <button type="submit" disabled={saving} className={submitClass}>
        {saving ? 'Signing in…' : 'Sign in'}
      </button>
      <button
        type="button"
        onClick={onForgotPassword}
        className="min-h-11 w-full text-sm font-semibold text-gold-300 underline underline-offset-4 hover:text-gold-200"
      >
        Forgot your password?
      </button>
    </form>
  );
}

/**
 * Requests a recovery email.
 *
 * Always reports the same thing whether or not the address has an account. Saying "no
 * account with that email" would turn this form into a way for anyone to check which
 * addresses are registered, and a player's email is the one identifier this app holds.
 */
export function ForgotPasswordForm({
  onCancel,
  returnTo,
}: {
  onCancel: () => void;
  returnTo?: string | null;
}) {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const resetWait = useEmailCooldown('recovery', email);

  const onSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (status === 'saving') return;
      setStatus('saving');
      setError(null);
      const result = await requestPasswordReset(email, returnTo);
      if (result.error) {
        setError(result.error);
        setStatus('idle');
        return;
      }
      setStatus('sent');
    },
    [email, requestPasswordReset, returnTo, status],
  );

  if (status === 'sent') {
    return (
      <div className="space-y-3">
        <p className="text-sm text-violet-200">
          If an account exists for{' '}
          <span className="font-semibold text-gold-300">{email}</span>, a link to set a new
          password is on its way. The link expires after an hour.
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 text-sm font-semibold text-gold-300 underline underline-offset-4 hover:text-gold-200"
        >
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <p className="text-xs text-violet-400">
        We&apos;ll email you a link to set a new one.
      </p>
      <label className="block">
        <span className="text-xs font-semibold text-violet-200">Email</span>
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={fieldClass}
        />
      </label>
      {error && <p role="alert" className="text-sm text-stat-temp">{error}</p>}
      <button type="submit" disabled={status === 'saving' || resetWait > 0} className={submitClass}>
        {status === 'saving' ? 'Sending…' : resetWait > 0 ? `Send again in ${resetWait}s` : 'Send reset link'}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="min-h-11 w-full text-sm font-semibold text-gold-300 underline underline-offset-4 hover:text-gold-200"
      >
        Back to sign in
      </button>
    </form>
  );
}

/**
 * Sets a new password for the session a recovery link established. Rendered only by
 * `/account/reset`, which has already checked that a recovery actually happened.
 */
export function NewPasswordForm({ onDone }: { onDone: () => void }) {
  const { updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      setSaving(true);
      setError(null);
      const result = await updatePassword(password);
      setSaving(false);
      if (result.error) {
        setError(result.error);
        return;
      }
      onDone();
    },
    [password, updatePassword, onDone],
  );

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block">
        <span className="text-xs font-semibold text-violet-200">New password</span>
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={fieldClass}
        />
      </label>
      {error && <p role="alert" className="text-sm text-stat-temp">{error}</p>}
      <button type="submit" disabled={saving} className={submitClass}>
        {saving ? 'Saving…' : 'Set new password'}
      </button>
    </form>
  );
}

type AuthMode = 'create' | 'signin' | 'forgot';

function writeModeToUrl(mode: AuthMode) {
  try {
    const url = new URL(window.location.href);
    if (mode === 'forgot') url.searchParams.delete('mode');
    else url.searchParams.set('mode', mode);
    window.history.replaceState(window.history.state, '', url);
  } catch {
    /* the URL is a convenience, never a requirement */
  }
}

/**
 * The signed-out door: ONE form at a time, with the choice stated plainly.
 *
 * A player who arrives from First Find (a returnTo is present) is almost certainly new, so the
 * default is "create account" with a primary "Start collecting"; "I already have an account"
 * is one tap away and is the default for anybody who reached this page without a destination.
 * The mode is kept in the URL (`?mode=`) so a refresh mid-flow does not flip it, and the
 * returnTo/target ride along untouched. Nothing here is stored.
 */
export function AuthEntry({ returnTo, target }: { returnTo: string | null; target?: string | null }) {
  const [picked, setPicked] = useState<AuthMode | null>(null);
  const urlMode = useAuthModeParam();
  const mode: AuthMode = picked ?? urlMode ?? (returnTo ? 'create' : 'signin');
  const formRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    formRef.current?.querySelector<HTMLElement>('input, button')?.focus();
  }, [mode]);

  const choose = (next: AuthMode) => {
    setPicked(next);
    writeModeToUrl(next);
  };
  const where = returnLabel(returnTo);
  const plant = target ? getCatalogueEntry(target)?.commonName : null;

  const tab = (id: Exclude<AuthMode, 'forgot'>, label: string) => (
    <button
      type="button"
      aria-pressed={mode === id}
      onClick={() => choose(id)}
      className={`min-h-11 flex-1 rounded-full px-3 text-sm font-bold ${
        mode === id ? 'bg-gold-500 text-violet-deep' : 'text-violet-100 hover:bg-plum-600'
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="panel p-5" aria-labelledby="auth-heading" data-auth-mode={mode}>
      <h2 id="auth-heading" className="font-display text-lg font-bold text-gold-plate">
        {mode === 'forgot' ? 'Reset your password' : mode === 'create' ? 'Start collecting' : 'Welcome back'}
      </h2>
      {mode !== 'forgot' && (
        <>
          <p className="mt-1 text-xs text-violet-300">
            {where
              ? `An account is how a find becomes a card. When you are in, you go straight back to ${where}${plant ? `, looking for ${plant}` : ''}.`
              : 'Your collection follows you to any device you sign in on.'}
          </p>
          <div role="group" aria-label="Account" className="mt-4 flex gap-1 rounded-full border border-violet-600 p-1">
            {tab('create', 'New here')}
            {tab('signin', 'I have an account')}
          </div>
        </>
      )}
      <div ref={formRef} className="mt-4">
        {mode === 'forgot' ? (
          <ForgotPasswordForm onCancel={() => choose('signin')} returnTo={returnTo} />
        ) : mode === 'signin' ? (
          <SignInForm onForgotPassword={() => setPicked('forgot')} />
        ) : (
          <SignUpForm returnTo={returnTo} onSwitchToSignIn={() => choose('signin')} />
        )}
      </div>
    </section>
  );
}
