import { useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'

import { GoogleSignInButton } from '@/components/GoogleSignInButton'
import { Button } from '@/components/ui/Button'

interface LoginProps {
  onSubmit: (email: string, password: string) => Promise<void>
  onCreateAccount: () => void
  // Returns to the welcome page.
  onBack: () => void
  error?: string | null
  notice?: string | null
  initialEmail?: string
  // Both set: show "Continue with Google" below the form (US-1-T-15).
  googleClientId?: string
  onGoogleCredential?: (credential: string) => Promise<void>
}

export function Login({
  onSubmit, onCreateAccount, onBack, error = null, notice = null, initialEmail = '', googleClientId, onGoogleCredential,
}: LoginProps) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)
    setIsSubmitting(true)

    try {
      await onSubmit(email.trim(), password)
    } catch (cause: unknown) {
      setSubmitError(cause instanceof Error ? cause.message : 'Could not sign in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // A refused Google sign-in shows its message in the same alert as the form.
  const handleGoogle = async (credential: string) => {
    if (!onGoogleCredential) return
    setSubmitError(null)
    try {
      await onGoogleCredential(credential)
    } catch (cause: unknown) {
      setSubmitError(cause instanceof Error ? cause.message : 'Could not sign in with Google. Please try again.')
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border bg-card p-7 shadow-sm sm:p-9" aria-labelledby="login-heading">
        <Button type="button" variant="ghost" className="-ml-2 mb-4 h-11 px-2" onClick={onBack} aria-label="Back to welcome">
          <ArrowLeft aria-hidden="true" />
          Back
        </Button>

        <div className="mb-8">
          <div className="mb-4 flex items-center gap-2">
            <img src="/logo.svg" alt="" className="h-10 w-auto rounded-md" />
            <p className="text-sm font-medium text-muted-foreground">FridgeWatch</p>
          </div>
          <h1 id="login-heading" className="text-3xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sign in to see what’s in your refrigerator.</p>
        </div>

        {notice && (
          <p role="status" className="mb-5 rounded-lg border bg-muted px-3 py-2 text-sm">{notice}</p>
        )}

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 w-full rounded-lg border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-12 w-full rounded-lg border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Enter your password"
            />
          </div>

          {(submitError || error) && (
            <p role="alert" className="text-sm text-destructive">{submitError || error}</p>
          )}

          <Button type="submit" className="h-12 w-full text-base" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        {googleClientId && onGoogleCredential && (
          <>
            <div role="separator" className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
            <GoogleSignInButton clientId={googleClientId} onCredential={handleGoogle} />
          </>
        )}

        <Button type="button" variant="link" className="mt-4 w-full text-sm" onClick={onCreateAccount}>
          Create an account
        </Button>
      </section>
    </main>
  )
}
