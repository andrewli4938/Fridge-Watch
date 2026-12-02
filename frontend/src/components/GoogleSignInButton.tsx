import { useEffect, useRef, useState } from 'react'

const GSI_SRC = 'https://accounts.google.com/gsi/client'

// The small part of Google Identity Services this component uses.
interface GoogleAccountsId {
  initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void
}
type GoogleWindow = Window & { google?: { accounts?: { id?: GoogleAccountsId } } }

interface GoogleSignInButtonProps {
  clientId: string
  onCredential: (credential: string) => void
}

// Google's own "Continue with Google" button (US-1-T-15). Google's script is loaded at runtime,
// not installed as a package. If it cannot load, the button and its divider are left out.
export function GoogleSignInButton({ clientId, onCredential }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  // Google keeps the first callback it is given, so read the latest handler through a ref.
  const onCredentialRef = useRef(onCredential)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    onCredentialRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    const showButton = () => {
      const googleId = (window as GoogleWindow).google?.accounts?.id
      const container = containerRef.current
      if (!googleId || !container) return
      googleId.initialize({
        client_id: clientId,
        callback: (response) => onCredentialRef.current(response.credential),
      })
      googleId.renderButton(container, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        width: container.offsetWidth || 320,
      })
    }

    if ((window as GoogleWindow).google?.accounts?.id) {
      showButton()
      return
    }

    // Add Google's script once, even if both account screens render this button.
    let script = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = GSI_SRC
      script.async = true
      document.head.appendChild(script)
    }
    const showFailure = () => {
      // Remove the failed script, so the next screen to show this button tries a fresh one
      // instead of waiting on an error event that has already fired.
      script.remove()
      setFailed(true)
    }
    script.addEventListener('load', showButton)
    script.addEventListener('error', showFailure)
    return () => {
      script.removeEventListener('load', showButton)
      script.removeEventListener('error', showFailure)
    }
  }, [clientId])

  // The "or" divider lives here, so it disappears with the button when Google cannot load.
  if (failed) return null
  return (
    <>
      <div role="separator" className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <div ref={containerRef} data-testid="google-sign-in" className="flex min-h-11 justify-center" />
    </>
  )
}
