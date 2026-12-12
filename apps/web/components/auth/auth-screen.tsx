'use client'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, ShieldCheck, Sparkles } from 'lucide-react'
import { api, SESSION_REQUEST_TIMEOUT_MS, type SignInResult } from '@/lib/api'
import { Brand } from '@/components/shared/brand'
import { DocumentArt } from '@/components/shared/document-art'

export function AuthScreen({
  onLogin,
}: {
  onLogin: (result: SignInResult) => void
}) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api<SignInResult>(
        `/api/auth/${mode === 'signup' ? 'register' : 'login'}`,
        undefined,
        {
          method: 'POST',
          signal: AbortSignal.timeout(SESSION_REQUEST_TIMEOUT_MS),
          body: JSON.stringify(
            mode === 'signup' ? { name, email, password } : { email, password },
          ),
        },
      )
      onLogin(result)
    } catch (err) {
      setError(
        err instanceof Error && err.name === 'TimeoutError'
          ? 'Sign-in timed out. Please try again.'
          : err instanceof Error
            ? err.message
            : 'Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="auth-shell">
      <section className="auth-story">
        <Brand />
        <div className="auth-story-center">
          <DocumentArt variant="auth" />
          <span className="eyebrow">YOUR KNOWLEDGE, SIMPLIFIED</span>
          <h1>
            Find clarity.
            <br />
            <em>One page at a time.</em>
          </h1>
          <p>
            Ask your documents. Get answers you can trace back to their source.
          </p>
        </div>
        <div className="story-foot">
          <ShieldCheck size={16} /> Account-scoped document library
        </div>
      </section>
      <section className="auth-side">
        <div className="auth-mobile-brand">
          <Brand />
        </div>
        <div className="auth-form-wrap">
          <div className="auth-heading">
            <span className="small-icon">
              <Sparkles size={21} />
            </span>
            <h2>
              {mode === 'signup' ? 'Make yourself at home.' : 'Welcome back.'}
            </h2>
            <p>
              {mode === 'signup'
                ? 'Create your free workspace.'
                : 'Sign in to your workspace.'}
            </p>
          </div>
          <form className="auth-form" onSubmit={submit}>
            {mode === 'signup' && (
              <label>
                Full name
                <input
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  required
                  minLength={2}
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              Password
              <span className="password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'signup'
                      ? 'At least 10 characters'
                      : 'Your password'
                  }
                  required
                  minLength={mode === 'signup' ? 10 : 1}
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </span>
            </label>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <button className="button primary auth-submit" disabled={busy}>
              {busy
                ? 'One moment…'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Sign in'}
              <ArrowRight size={18} />
            </button>
          </form>
          <div className="auth-switch">
            {mode === 'signup'
              ? 'Already have an account?'
              : 'New to ViralLens?'}{' '}
            <button
              onClick={() => {
                setMode(mode === 'signup' ? 'login' : 'signup')
                setError('')
              }}
            >
              {mode === 'signup' ? 'Sign in' : 'Create an account'}
            </button>
          </div>
          <p className="privacy-note">
            <ShieldCheck size={15} /> Your files are scoped to your account.
          </p>
        </div>
        <span className="auth-footer">Made for curious minds.</span>
      </section>
    </main>
  )
}
