import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import { CameraPermission } from './CameraPermission'

describe('CameraPermission', () => {
  let mockTrack: {
    stop: ReturnType<typeof vi.fn>
    addEventListener: ReturnType<typeof vi.fn>
    removeEventListener: ReturnType<typeof vi.fn>
    dispatchEvent: ReturnType<typeof vi.fn>
  }
  let mockStream: MediaStream
  let endedListener: (() => void) | null = null

  beforeEach(() => {
    endedListener = null
    mockTrack = {
      stop: vi.fn(),
      addEventListener: vi.fn((event: string, cb: () => void) => {
        if (event === 'ended') {
          endedListener = cb
        }
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }

    mockStream = {
      getTracks: vi.fn(() => [mockTrack as unknown as MediaStreamTrack]),
      getVideoTracks: vi.fn(() => [mockTrack as unknown as MediaStreamTrack]),
    } as unknown as MediaStream

    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      configurable: true,
      value: {
        getUserMedia: vi.fn(),
      },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('US-9-T-3: AC 1 - when camera permission is granted, renders camera feed and starts decode loop', async () => {
    vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValueOnce(mockStream)

    render(
      <CameraPermission>
        {(stream) => (
          <div data-testid="camera-feed">
            Feed active: {stream ? 'yes' : 'no'}
          </div>
        )}
      </CameraPermission>
    )

    // Should render camera feed once getUserMedia resolves
    await waitFor(() => {
      expect(screen.getByTestId('camera-feed')).toBeInTheDocument()
    })
    expect(screen.getByTestId('camera-feed')).toHaveTextContent('Feed active: yes')
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: 'environment' },
    })
  })

  it('US-9-T-3: AC 2 - when camera permission is denied, shows denial message and manual entry field', async () => {
    const error = new DOMException('Permission denied', 'NotAllowedError')
    vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValueOnce(error)

    render(<CameraPermission onScan={vi.fn()} />)

    await waitFor(() => {
      expect(
        screen.getByText(/camera access was denied/i)
      ).toBeInTheDocument()
    })

    // Manual entry fallback is visible, no blank screen
    expect(screen.getByLabelText(/barcode number/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /submit|add/i })).toBeInTheDocument()
  })

  it('US-9-T-3: AC 2 - when no camera is found, shows no-camera message and manual entry field', async () => {
    const error = new DOMException('Requested device not found', 'NotFoundError')
    vi.mocked(navigator.mediaDevices.getUserMedia).mockRejectedValueOnce(error)

    render(<CameraPermission onScan={vi.fn()} />)

    await waitFor(() => {
      expect(
        screen.getByText(/no camera was found on this device/i)
      ).toBeInTheDocument()
    })

    // Manual entry fallback is visible, no blank screen
    expect(screen.getByLabelText(/barcode number/i)).toBeInTheDocument()
  })

  it('US-9-T-3: mid-session revoke transitions to denied state without page reload', async () => {
    vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValueOnce(mockStream)

    render(
      <CameraPermission onScan={vi.fn()}>
        {() => <div data-testid="live-stream">Live</div>}
      </CameraPermission>
    )

    await waitFor(() => {
      expect(screen.getByTestId('live-stream')).toBeInTheDocument()
    })

    // Simulate browser track 'ended' event (user revokes permission mid-session)
    expect(endedListener).not.toBeNull()
    act(() => {
      endedListener!()
    })

    await waitFor(() => {
      expect(
        screen.getByText(/camera access was denied/i)
      ).toBeInTheDocument()
    })
    expect(screen.queryByTestId('live-stream')).not.toBeInTheDocument()
    expect(mockTrack.stop).toHaveBeenCalled()
  })

  it('US-9-T-3: unmounting stops all stream tracks to release camera', async () => {
    vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValueOnce(mockStream)

    const { unmount } = render(
      <CameraPermission>
        {() => <div>Live</div>}
      </CameraPermission>
    )

    await waitFor(() => {
      expect(screen.getByText('Live')).toBeInTheDocument()
    })

    unmount()

    expect(mockTrack.stop).toHaveBeenCalled()
  })

  it('does not stop or re-request the camera stream when re-rendered with a new onStreamReady callback (#141)', async () => {
    vi.mocked(navigator.mediaDevices.getUserMedia).mockResolvedValue(mockStream)

    const { rerender, unmount } = render(
      <CameraPermission onStreamReady={() => {}}>
        {() => <div>Live</div>}
      </CameraPermission>
    )

    await waitFor(() => {
      expect(screen.getByText('Live')).toBeInTheDocument()
    })
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(1)
    expect(mockTrack.stop).not.toHaveBeenCalled()

    rerender(
      <CameraPermission onStreamReady={() => {}}>
        {() => <div>Live</div>}
      </CameraPermission>
    )

    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(1)
    expect(mockTrack.stop).not.toHaveBeenCalled()

    unmount()
    expect(mockTrack.stop).toHaveBeenCalledTimes(1)
  })
})
