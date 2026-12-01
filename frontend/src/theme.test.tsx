import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cwd } from 'node:process'
import { describe, expect, it } from 'vitest'

const frontendRoot = cwd()
const stylesheet = readFileSync(resolve(frontendRoot, 'src/index.css'), 'utf8')
const html = readFileSync(resolve(frontendRoot, 'index.html'), 'utf8')

describe('FridgeWatch shared theme', () => {
  it('US-16-T-5 AC1 defines tinted light and dark shadcn color tokens', () => {
    expect(stylesheet).toMatch(/:root\s*\{[\s\S]*?--background:\s*oklch\(/)
    expect(stylesheet).toMatch(/\.dark\s*\{[\s\S]*?--background:\s*oklch\(/)
    expect(stylesheet).not.toMatch(/--background:\s*oklch\(1\s+0\s+0\)/)
    expect(stylesheet).toMatch(/--primary:\s*oklch\(/)
    expect(stylesheet).toMatch(/--accent:\s*oklch\(/)
  })

  it('US-16-T-5 AC2 loads DM Sans for body text and Lora for headings', () => {
    expect(stylesheet).toContain('font-family: "DM Sans"')
    expect(stylesheet).toContain('font-family: "Lora"')
    expect(stylesheet).toContain('./assets/fonts/DM-Sans-Variable.ttf')
    expect(stylesheet).toContain('./assets/fonts/Lora-Variable.ttf')
    expect(html).not.toContain('fonts.googleapis.com')
    expect(stylesheet).toMatch(/--font-sans:\s*"DM Sans"/)
    expect(stylesheet).toMatch(/--font-heading:\s*"Lora"/)
    expect(stylesheet).toMatch(/h1, h2, h3, h4, h5, h6\s*\{\s*@apply font-heading;/)
  })

  it('US-16-T-5 AC3 derives the shadcn radius scale from one shared radius', () => {
    expect(stylesheet).toMatch(/--radius:\s*0\.875rem/)
    expect(stylesheet).toMatch(/--radius-lg:\s*var\(--radius\)/)
    expect(stylesheet).toMatch(/--radius-sm:\s*calc\(var\(--radius\)/)
  })

  it('US-16-T-5 AC4 applies theme background, foreground, and typography globally', () => {
    expect(stylesheet).toMatch(/body\s*\{\s*@apply bg-background text-foreground;/)
    expect(stylesheet).toMatch(/html\s*\{\s*@apply font-sans;/)
    expect(stylesheet).toMatch(/h1, h2, h3, h4, h5, h6\s*\{\s*@apply font-heading;/)
  })

  it('extends side vine borders to at least the full viewport height', () => {
    expect(stylesheet).toMatch(/body\s*\{[\s\S]*?min-height:\s*100vh;[\s\S]*?min-height:\s*100dvh;/)
    expect(stylesheet).toMatch(/body::before,\s*body::after,[\s\S]*?inset-block:\s*0;/)
  })
})
