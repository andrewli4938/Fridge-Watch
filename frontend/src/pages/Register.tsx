import { useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'

import { GoogleSignInButton } from '@/components/GoogleSignInButton'
import { Button } from '@/components/ui/Button'

interface RegisterProps {
  onSubmit: (email: string, password: string, name: string) => Promise<void>
  onBackToLogin: () => void
  // Returns to the welcome page.
  onBack: () => void
  // Both set: show "Continue with Google" below the form (US-1-T-15).
  googleClientId?: string
  onGoogleCredential?: (credential: string) => Promise<void>
}

export function Register({ onSubmit, onBackToLogin, onBack, googleClientId, onGoogleCredential }: RegisterProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    setSubmitError(null)
    setIsSubmitting(true)

    try {
      // Send what was typed; the server trims both, lowercases the email, and stores a blank name as null.
      await onSubmit(email, password, name)
    } catch (cause: unknown) {
      // Every field is left as typed so the user can fix it and try again.
      setSubmitError(cause instanceof Error ? cause.message : 'Could not create your account. Please try again.')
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
      <section className="w-full max-w-md rounded-2xl border bg-card p-7 shadow-sm sm:p-9" aria-labelledby="register-heading">
        <Button type="button" variant="ghost" className="-ml-2 mb-4 h-11 px-2" onClick={onBack} aria-label="Back to welcome">
          <ArrowLeft aria-hidden="true" />
          Back
        </Button>

        <div className="mb-8">
          <div className="mb-4 flex items-center gap-2">
            <img src="/logo.svg" alt="" className="h-10 w-auto rounded-md" />
            <p className="text-sm font-medium text-muted-foreground">FridgeWatch</p>
          </div>
          <h1 id="register-heading" className="text-3xl font-semibold tracking-tight">Create your account</h1>
          <p className="mt-2 text-sm text-muted-foreground">Use your email and a password of at least 8 characters.</p>
        </div>

        {/* noValidate: the server's messages are shown instead of the browser's popups. */}
        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <label htmlFor="register-name" className="text-sm font-medium">Name (optional)</label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              autoCapitalize="words"
              enterKeyHint="next"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-12 w-full rounded-lg border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="What should we call you?"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="register-email" className="text-sm font-medium">Email</label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 w-full rounded-lg border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="register-password" className="text-sm font-medium">Password</label>
            <input
              id="register-password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-12 w-full rounded-lg border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="At least 8 characters"
            />
          </div>

          {submitError && (
            <p role="alert" className="text-sm text-destructive">{submitError}</p>
          )}

          <Button type="submit" className="h-12 w-full text-base" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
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

        <Button type="button" variant="link" className="mt-4 w-full text-sm" onClick={onBackToLogin}>
          Back to sign in
        </Button>
      </section>
    </main>
  )
}
