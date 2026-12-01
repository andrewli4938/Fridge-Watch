import { useState, useEffect, useRef, type ReactNode } from 'react'
import { PermissionDenied } from './PermissionDenied'
import { NoCameraFound } from './NoCameraFound'

export type CameraPermissionState = 'idle' | 'requesting' | 'granted' | 'denied' | 'no-camera'

export interface CameraPermissionProps {
  children?: ((stream: MediaStream) => ReactNode) | ReactNode
  onScan?: (barcode: string) => void
  onStreamReady?: (stream: MediaStream) => void
  fallback?: ReactNode
}

export function CameraPermission({
  children,
  onScan,
  onStreamReady,
  fallback,
}: CameraPermissionProps) {
  const [permissionState, setPermissionState] = useState<CameraPermissionState>(() => {
    if (typeof navigator !== 'undefined' && !navigator.mediaDevices?.getUserMedia) {
      return 'no-camera'
    }
    return 'requesting'
  })
  const [stream, setStream] = useState<MediaStream | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const onStreamReadyRef = useRef(onStreamReady)

  useEffect(() => {
    onStreamReadyRef.current = onStreamReady
  }, [onStreamReady])

  useEffect(() => {
    let isCancelled = false
    let endedTrack: MediaStreamTrack | null = null
    let endedHandler: (() => void) | null = null

    if (!navigator.mediaDevices?.getUserMedia) {
      return
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((mediaStream) => {
        if (isCancelled) {
          mediaStream.getTracks().forEach((track) => track.stop())
          return
        }

        streamRef.current = mediaStream
        setStream(mediaStream)
        setPermissionState('granted')
        onStreamReadyRef.current?.(mediaStream)

        // Mid-session permission revocation listener
        const videoTrack = mediaStream.getVideoTracks()[0]
        if (videoTrack) {
          const handleEnded = () => {
            mediaStream.getTracks().forEach((track) => track.stop())
            streamRef.current = null
            setStream(null)
            setPermissionState('denied')
          }
          videoTrack.addEventListener('ended', handleEnded)
          endedTrack = videoTrack
          endedHandler = handleEnded
        }
      })
      .catch((err: unknown) => {
        if (isCancelled) return

        const errorName =
          err instanceof Error || (err && typeof err === 'object' && 'name' in err)
            ? (err as { name: string }).name
            : ''

        if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
          setPermissionState('no-camera')
        } else {
          setPermissionState('denied')
        }
      })

    return () => {
      isCancelled = true
      if (endedTrack && endedHandler) {
        endedTrack.removeEventListener('ended', endedHandler)
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
        streamRef.current = null
      }
    }
  }, [])

  if (permissionState === 'denied') {
    return (
      <PermissionDenied
        message="Camera access was denied. Allow camera access in your browser or device settings, then reload."
        onScan={onScan}
        fallback={fallback}
      />
    )
  }

  if (permissionState === 'no-camera') {
    return (
      <NoCameraFound
        message="No camera was found on this device."
        onScan={onScan}
        fallback={fallback}
      />
    )
  }

  if (permissionState === 'requesting') {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground animate-pulse">
        <p className="text-sm">Requesting camera access...</p>
      </div>
    )
  }

  // Granted
  if (typeof children === 'function' && stream) {
    return <>{children(stream)}</>
  }

  return <>{children}</>
}
