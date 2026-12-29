import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { apiService } from '../services/api';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export function AuthModal({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [studyField, setStudyField] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [googleProfileRequired, setGoogleProfileRequired] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const googleButton = useRef(null);
  const googleProfile = useRef({ age, studyField });
  const submitRef = useRef(null);

  const submit = useCallback(async (action) => {
    setFormError('');
    setIsSubmitting(true);
    try {
      const session = await action();
      apiService.setAuthToken(session.token);
      await onAuthenticated();
    } catch (error) {
      if (error.requiresProfile) setGoogleProfileRequired(true);
      setFormError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }, [onAuthenticated]);

  useEffect(() => {
    googleProfile.current = { age, studyField };
  }, [age, studyField]);

  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleButton.current) return undefined;

    const renderGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleButton.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          const profile = googleProfile.current;
          const ageValue = profile.age ? Number(profile.age) : undefined;
          await submitRef.current(async () => apiService.loginWithGoogle({
            credential,
            age: ageValue,
            studyField: profile.studyField || undefined
          }));
        }
      });
      window.google.accounts.id.renderButton(googleButton.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 360
      });
    };

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      if (window.google?.accounts?.id) renderGoogleButton();
      else existingScript.addEventListener('load', renderGoogleButton, { once: true });
      return () => existingScript.removeEventListener('load', renderGoogleButton);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', renderGoogleButton, { once: true });
    document.head.appendChild(script);
    return () => script.removeEventListener('load', renderGoogleButton);
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;

    if (mode === 'register') {
      await submit(() => apiService.register({
        name,
        email,
        age: Number(age),
        studyField,
        password
      }));
      return;
    }

    await submit(() => apiService.login({ email, password }));
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="auth-title"
        aria-modal="true"
        className="silver-card w-full max-w-lg rounded-3xl p-6 shadow-2xl sm:p-8"
        role="dialog"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ff9368]">
              Your focus, saved
            </p>
            <h2 id="auth-title" className="mt-2 text-2xl font-extrabold text-white">
              {mode === 'register' ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Your workspace and progress stay yours on every visit.
            </p>
          </div>
          <button
            aria-label="Close sign-in dialog"
            className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white"
            onClick={onClose}
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-xl border border-white/10 bg-black/20 p-1">
          {[
            { id: 'login', label: 'Sign in' },
            { id: 'register', label: 'Create account' }
          ].map((tab) => (
            <button
              aria-pressed={mode === tab.id}
              className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                mode === tab.id ? 'bronze-gradient-btn text-white' : 'text-slate-400 hover:text-white'
              }`}
              key={tab.id}
              onClick={() => {
                setMode(tab.id);
                setFormError('');
              }}
              type="button"
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label className="block space-y-1.5 text-sm font-medium text-slate-300">
                Full name
                <input
                  autoComplete="name"
                  className="w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 text-white placeholder:text-slate-500"
                  maxLength={100}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  required
                  value={name}
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 text-sm font-medium text-slate-300">
                  Age
                  <input
                    className="w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 text-white"
                    max="120"
                    min="13"
                    onChange={(event) => setAge(event.target.value)}
                    required
                    type="number"
                    value={age}
                  />
                </label>
                <label className="block space-y-1.5 text-sm font-medium text-slate-300">
                  Field of study
                  <input
                    autoComplete="organization-title"
                    className="w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 text-white placeholder:text-slate-500"
                    maxLength={100}
                    onChange={(event) => setStudyField(event.target.value)}
                    placeholder="e.g. Computer Science"
                    required
                    value={studyField}
                  />
                </label>
              </div>
            </>
          )}

          {googleProfileRequired && mode !== 'register' && (
            <div className="space-y-4 rounded-2xl border border-[#c58ad9]/25 bg-[#c58ad9]/5 p-4">
              <p className="text-sm text-slate-300">
                Add these details to finish creating your Google account.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 text-sm font-medium text-slate-300">
                  Age
                  <input
                    className="w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 text-white"
                    max="120"
                    min="13"
                    onChange={(event) => setAge(event.target.value)}
                    required
                    type="number"
                    value={age}
                  />
                </label>
                <label className="block space-y-1.5 text-sm font-medium text-slate-300">
                  Field of study
                  <input
                    className="w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 text-white placeholder:text-slate-500"
                    maxLength={100}
                    onChange={(event) => setStudyField(event.target.value)}
                    placeholder="e.g. Computer Science"
                    required
                    value={studyField}
                  />
                </label>
              </div>
            </div>
          )}

          <label className="block space-y-1.5 text-sm font-medium text-slate-300">
            Email address
            <input
              autoComplete="email"
              className="w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 text-white placeholder:text-slate-500"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              type="email"
              value={email}
            />
          </label>

          <label className="block space-y-1.5 text-sm font-medium text-slate-300">
            Password
            <input
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              className="w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 text-white placeholder:text-slate-500"
              maxLength={128}
              minLength={mode === 'register' ? 8 : undefined}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
              required
              type="password"
              value={password}
            />
          </label>

          {formError && (
            <p className="rounded-xl border border-rose-400/25 bg-rose-950/30 px-3.5 py-3 text-sm text-rose-200" role="alert">
              {formError}
            </p>
          )}

          <button
            className="bronze-gradient-btn w-full rounded-xl px-4 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wider text-slate-500">
          <span className="h-px flex-1 bg-white/10" />
          or continue with
          <span className="h-px flex-1 bg-white/10" />
        </div>

        {GOOGLE_CLIENT_ID ? (
          <div className="flex min-h-10 justify-center" ref={googleButton} />
        ) : (
          <p className="rounded-xl border border-white/10 px-4 py-3 text-center text-xs text-slate-500">
            Google sign-in is unavailable until VITE_GOOGLE_CLIENT_ID is configured.
          </p>
        )}
        {isSubmitting && (
          <p className="mt-3 text-center text-xs text-slate-500" aria-live="polite">
            Verifying your account…
          </p>
        )}
      </section>
    </div>
  );
}
