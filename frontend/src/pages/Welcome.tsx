import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { Button } from '@/components/ui/Button'

interface WelcomeProps {
  onSignIn: () => void
  onCreateAccount: () => void
}

const INTRO_DURATION_MS = 2000

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function Welcome({ onSignIn, onCreateAccount }: WelcomeProps) {
  const [isIntroFinished, setIsIntroFinished] = useState(prefersReducedMotion)
  const skipRef = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  function finishIntro() {
    // Do not leave keyboard focus on the skip button when it disappears.
    if (document.activeElement === skipRef.current) headingRef.current?.focus()
    setIsIntroFinished(true)
  }

  useEffect(() => {
    if (isIntroFinished) return
    const timer = window.setTimeout(finishIntro, INTRO_DURATION_MS)
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const handleMotionChange = () => { if (motion?.matches) finishIntro() }
    motion?.addEventListener('change', handleMotionChange)
    return () => {
      window.clearTimeout(timer)
      motion?.removeEventListener('change', handleMotionChange)
    }
  }, [isIntroFinished])

  return (
    <main
      className="welcome-page"
      data-intro-state={isIntroFinished ? 'finished' : 'playing'}
      style={{ '--welcome-duration': `${INTRO_DURATION_MS}ms` } as CSSProperties}
    >
      {!isIntroFinished && (
        <button
          type="button"
          ref={skipRef}
          className="welcome-skip"
          onClick={finishIntro}
        >
          Skip intro
        </button>
      )}

      <div className="welcome-intro" aria-hidden="true" data-testid="welcome-intro">
        <div className="welcome-fridge-stage">
          <div className="welcome-fridge">
            <div className="welcome-fridge-interior">
              <span className="welcome-shelf" />
              <span className="welcome-shelf" />
              <span className="welcome-food welcome-food-left" />
              <span className="welcome-food welcome-food-right" />
            </div>
            <div className="welcome-light" />
            <div className="welcome-mist">
              <span /><span /><span />
            </div>
            <div className="welcome-fridge-door">
              <div className="welcome-door-front">
                <span className="welcome-handle" />
                <span className="welcome-freezer-line" />
              </div>
              <div className="welcome-door-back"><span /><span /></div>
            </div>
          </div>
        </div>
      </div>

      <section className="welcome-content" aria-labelledby="welcome-heading" onFocusCapture={finishIntro}>
        <img className="welcome-logo" src="/logo.svg" alt="FridgeWatch logo" />
        <p className="welcome-brand">FridgeWatch</p>
        <h1 id="welcome-heading" ref={headingRef} tabIndex={-1}>Know what’s fresh. Use what you have.</h1>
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
