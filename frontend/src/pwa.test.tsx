import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cwd } from 'node:process'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AddToHomeScreenHint } from '@/components/AddToHomeScreenHint'
import { App } from '@/App'
import { shouldShowAddToHomeScreenHint } from '@/lib/shouldShowAddToHomeScreenHint'

const frontendRoot = cwd()
const readFrontendFile = (path: string) => readFileSync(resolve(frontendRoot, path))
const manifest = JSON.parse(readFrontendFile('public/manifest.webmanifest').toString('utf8')) as {
  name: string
  start_url: string
  display: string
  icons: Array<{ src: string; sizes: string; type: string }>
}
const indexHtml = readFrontendFile('index.html').toString('utf8')
const iPhoneSafari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const iPhoneChrome = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/ CriOS/123.0.0.0 Mobile/15E148 Safari/604.1'
const androidChrome = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/123.0.0.0 Mobile Safari/537.36'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('US-14-T-1 Home Screen install support', () => {
  it('US-14-T-1 AC1 links a standalone FridgeWatch manifest with both app icons', () => {
    expect(indexHtml).toContain('rel="manifest" href="/manifest.webmanifest"')
    expect(indexHtml).toContain('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon-180.png"')
    expect(manifest).toMatchObject({ name: 'FridgeWatch', start_url: '/', display: 'standalone' })
    expect(manifest.icons).toEqual(expect.arrayContaining([
      expect.objectContaining({ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }),
      expect.objectContaining({ src: '/icon-512.png', sizes: '512x512', type: 'image/png' }),
    ]))
  })

  it('US-14-T-1 AC2 provides valid PNG icons at their named dimensions', () => {
    const iconSizes = [
      ['public/icon-192.png', 192],
      ['public/icon-512.png', 512],
      ['public/apple-touch-icon-180.png', 180],
    ] as const
    const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

    for (const [path, size] of iconSizes) {
      const icon = readFrontendFile(path)
      expect(icon.subarray(0, 8)).toEqual(pngSignature)
      expect(icon.readUInt32BE(16)).toBe(size)
      expect(icon.readUInt32BE(20)).toBe(size)
    }
  })

  it('US-14-T-1 AC3 shows the hint only in iPhone Safari and not in standalone mode', () => {
    expect(shouldShowAddToHomeScreenHint(iPhoneSafari, false)).toBe(true)
    expect(shouldShowAddToHomeScreenHint(iPhoneSafari, true)).toBe(false)
    expect(shouldShowAddToHomeScreenHint(iPhoneChrome, false)).toBe(false)
    expect(shouldShowAddToHomeScreenHint(androidChrome, false)).toBe(false)
    expect(shouldShowAddToHomeScreenHint('Mozilla/5.0 (Windows NT 10.0) Chrome/123 Safari/537.36', false)).toBe(false)
  })

  it('US-14-T-1 AC4 renders the Safari install instructions in the app', () => {
    const originalUserAgent = navigator.userAgent
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: iPhoneSafari })
    vi.stubEnv('VITE_API_URL', '')
    render(<App />)
    expect(screen.getByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).toBeVisible()
    expect(screen.getByText('In Safari, tap Share, then choose “Add to Home Screen.”')).toBeVisible()
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: originalUserAgent })
  })

  it('US-14-T-1 AC4 hides the hint when the component is not eligible', () => {
    render(<AddToHomeScreenHint visible={false} />)
    expect(screen.queryByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).not.toBeInTheDocument()
  })
})
