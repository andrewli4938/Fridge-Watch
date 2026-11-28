import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/Button'

interface RegisterProps {
  onSubmit: (email: string, password: string, name: string) => Promise<void>
  onBackToLogin: () => void
}

export function Register({ onSubmit, onBackToLogin }: RegisterProps) {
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

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-2xl border bg-card p-7 shadow-sm sm:p-9" aria-labelledby="register-heading">
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-muted-foreground">FridgeWatch</p>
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
              className="h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
              className="h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="At least 8 characters"
            />
          </div>

          {submitError && (
            <p role="alert" className="text-sm text-destructive">{submitError}</p>
          )}

          <Button type="submit" className="h-11 w-full text-sm" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        <Button type="button" variant="link" className="mt-4 w-full text-sm" onClick={onBackToLogin}>
          Back to sign in
        </Button>
      </section>
    </main>
  )
}
