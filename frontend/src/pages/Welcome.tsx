import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/Button'

interface WelcomeProps {
  onSignIn: () => void
  onCreateAccount: () => void
}

const INTRO_DURATION_MS = 1800

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function Welcome({ onSignIn, onCreateAccount }: WelcomeProps) {
  const [isIntroFinished, setIsIntroFinished] = useState(prefersReducedMotion)

  useEffect(() => {
    if (isIntroFinished) return
    const timer = window.setTimeout(() => setIsIntroFinished(true), INTRO_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [isIntroFinished])

  return (
    <main
      className="welcome-page"
      data-intro-state={isIntroFinished ? 'finished' : 'playing'}
    >
      {!isIntroFinished && (
        <button
          type="button"
          className="welcome-skip"
          onClick={() => setIsIntroFinished(true)}
        >
          Skip intro
        </button>
      )}

      <div className="welcome-intro" aria-hidden="true">
        <div className="welcome-fridge-stage">
          <div className="welcome-fridge">
            <div className="welcome-fridge-interior">
              <span className="welcome-shelf" />
              <span className="welcome-shelf" />
              <span className="welcome-food welcome-food-left" />
              <span className="welcome-food welcome-food-right" />
            </div>
            <div className="welcome-fridge-door">
              <span className="welcome-handle" />
              <span className="welcome-freezer-line" />
            </div>
          </div>
        </div>
      </div>

      <section className="welcome-content" aria-labelledby="welcome-heading">
        <img className="welcome-logo" src="/logo.svg" alt="FridgeWatch logo" />
        <p className="welcome-brand">FridgeWatch</p>
        <h1 id="welcome-heading">Know what’s fresh. Use what you have.</h1>
        <p className="welcome-description">
          Track what’s in your refrigerator and see what needs attention before it expires.
        </p>
        <div className="welcome-actions">
          <Button type="button" className="h-12 w-full text-base" onClick={onCreateAccount}>
            Create account
          </Button>
          <Button type="button" variant="outline" className="h-12 w-full text-base" onClick={onSignIn}>
            Sign in
          </Button>
        </div>
      </section>
    </main>
  )
}
