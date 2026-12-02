import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cwd } from 'node:process'
import { describe, expect, it, vi } from 'vitest'

import { fetchItems, loginUser } from '@/api'
import { getProduct } from '@/services/productApi'

interface VercelRewrite {
  source: string
  destination: string
}

interface VercelConfig {
  rewrites?: VercelRewrite[]
}

const frontendRoot = cwd()
const repoRoot = resolve(frontendRoot, '..')

function loadVercelConfig(): VercelConfig {
  const vercelPath = resolve(frontendRoot, 'vercel.json')
  expect(existsSync(vercelPath)).toBe(true)
  const raw = readFileSync(vercelPath, 'utf8')
  return JSON.parse(raw) as VercelConfig
}

describe('US-14-T-2 Deployment Configuration', () => {
  it('US-14-T-2 AC1: frontend/vercel.json configures client SPA rewrites and /api/* proxy to Render', () => {
    const config = loadVercelConfig()
    expect(config.rewrites).toBeDefined()
    expect(Array.isArray(config.rewrites)).toBe(true)

    // Verify /api/* reverse proxy to Render backend with exact destination
    const apiRewrite = config.rewrites?.find((r) => r.source === '/api/:path*')
    expect(apiRewrite).toBeDefined()
    expect(apiRewrite?.destination).toBe('https://fridge-watch-backend.onrender.com/:path*')

    // Verify SPA fallback rewrite to /index.html
    const spaRewrite = config.rewrites?.find((r) => r.source === '/(.*)')
    expect(spaRewrite).toBeDefined()
    expect(spaRewrite?.destination).toBe('/index.html')
  })

  it('US-14-T-2 AC2: render.yaml specifies backend web service, python 3.12.3, commands, and sync: false env vars', () => {
    const renderPath = resolve(repoRoot, 'render.yaml')
    expect(existsSync(renderPath)).toBe(true)

    const raw = readFileSync(renderPath, 'utf8')
    expect(raw).toMatch(/type:\s*web/)
    expect(raw).toMatch(/env:\s*python/)
    expect(raw).toMatch(/buildCommand:\s*pip install -r backend\/requirements\.txt/)
    expect(raw).toMatch(/startCommand:\s*uvicorn backend\.main:app --host 0\.0\.0\.0 --port \$PORT/)
    expect(raw).toMatch(/key:\s*DATABASE_URL[\s\S]*?sync:\s*false/)
    expect(raw).toMatch(/key:\s*SECRET_KEY[\s\S]*?sync:\s*false/)
    expect(raw).toMatch(/key:\s*PYTHON_VERSION[\s\S]*?value:\s*3\.12\.3[\s\S]*?sync:\s*false/)
  })

  it('US-14-T-2 AC3: backend/main.py configures CORS for production Vercel domain and localhost', () => {
    const mainPyPath = resolve(repoRoot, 'backend/main.py')
    expect(existsSync(mainPyPath)).toBe(true)

    const raw = readFileSync(mainPyPath, 'utf8')
    expect(raw).toMatch(/CORSMiddleware/)
    // Must preserve localhost development origins
    expect(raw).toMatch(/http:\/\/localhost:5173/)
    // Must include exact production Vercel domain
    expect(raw).toMatch(/https:\/\/fridgewatch\.vercel\.app/)
  })

  it('US-14-T-2 AC4: API clients route through /api proxy without URL errors when VITE_API_URL is /api or /api/', async () => {
    const originalFetch = globalThis.fetch
    try {
      const mockFetch = vi.fn().mockImplementation((url: string) => {
        if (url.includes('/items')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => [],
          } as Response)
        }
        if (url.includes('/auth/login')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ access_token: 'token123', token_type: 'bearer' }),
          } as Response)
        }
        if (url.includes('/products/')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ barcode: '012345', name: 'Milk', food_type: 'dairy' }),
          } as Response)
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({}),
        } as Response)
      })
      globalThis.fetch = mockFetch

      // Test with relative '/api'
      vi.stubEnv('VITE_API_URL', '/api')
      await fetchItems()
      expect(mockFetch).toHaveBeenLastCalledWith('/api/items', expect.any(Object))

      await loginUser('test@example.com', 'password123')
      expect(mockFetch).toHaveBeenLastCalledWith('/api/auth/login', expect.any(Object))

      await getProduct('012345')
      expect(mockFetch).toHaveBeenLastCalledWith('/api/products/012345', expect.any(Object))

      // Test with trailing slash '/api/' to verify trim
      vi.stubEnv('VITE_API_URL', '/api/')
      await fetchItems()
      expect(mockFetch).toHaveBeenLastCalledWith('/api/items', expect.any(Object))
    } finally {
      globalThis.fetch = originalFetch
      vi.unstubAllEnvs()
    }
  })
})
