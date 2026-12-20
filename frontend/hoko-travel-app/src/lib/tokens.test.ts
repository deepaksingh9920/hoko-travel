import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'src/index.css'), 'utf8')

describe('design token contract (src/index.css)', () => {
  it('loads Fontshare before Tailwind so the import is not dropped', () => {
    const fontshare = css.indexOf('@import url(')
    const tailwind = css.indexOf('@import "tailwindcss"')
    expect(fontshare).toBeGreaterThanOrEqual(0)
    expect(fontshare).toBeLessThan(tailwind)
  })

  it('defines primitive palette tokens', () => {
    expect(css).toMatch(/--lagoon-700:\s*#[0-9a-fA-F]{6}/)
    expect(css).toMatch(/--lagoon-400:\s*#[0-9a-fA-F]{6}/)
    expect(css).toMatch(/--paper:\s*#[0-9a-fA-F]{6}/)
    expect(css).toMatch(/--success-700:\s*#[0-9a-fA-F]{6}/)
  })

  it('maps semantic tokens onto primitives', () => {
    expect(css).toMatch(/--primary:\s*var\(--lagoon-700\)/)
    expect(css).toMatch(/--success:\s*var\(--success-700\)/)
  })

  it('defines all accent presets in light and dark', () => {
    for (const preset of ['indigo', 'amber', 'sky', 'berry']) {
      expect(css).toContain(`[data-accent='${preset}']`)
      expect(css).toContain(`.dark[data-accent='${preset}']`)
    }
  })

  it('wires the font and radius tokens', () => {
    expect(css).toMatch(/--font-display:[^;]*Satoshi/)
    expect(css).toMatch(/--font-mono:[^;]*Satoshi/)
    expect(css).not.toContain('Geist Mono')
    expect(css).toMatch(/--r-card:\s*18px/)
  })
})
