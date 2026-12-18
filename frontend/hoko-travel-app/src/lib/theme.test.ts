import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ACCENTS,
  ACCENT_STORAGE_KEY,
  THEME_STORAGE_KEY,
  applyTheme,
  resolveInitialAccent,
  resolveInitialTheme,
  useTheme,
} from './theme'

function stubSystemDark(dark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: dark,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }))
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  delete document.documentElement.dataset.accent
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('storage keys', () => {
  it('uses the DESIGN.md persistence keys', () => {
    expect(THEME_STORAGE_KEY).toBe('hoko_theme')
    expect(ACCENT_STORAGE_KEY).toBe('hoko_accent')
  })

  it('offers lagoon first, then the four presets', () => {
    expect(ACCENTS).toEqual(['lagoon', 'indigo', 'amber', 'sky', 'berry'])
  })
})

describe('resolveInitialTheme', () => {
  it('stored value wins over the system preference', () => {
    expect(resolveInitialTheme('dark', false)).toBe('dark')
    expect(resolveInitialTheme('light', true)).toBe('light')
  })

  it('falls back to the system preference when nothing is stored', () => {
    expect(resolveInitialTheme(null, true)).toBe('dark')
    expect(resolveInitialTheme(null, false)).toBe('light')
  })

  it('treats invalid stored values as absent', () => {
    expect(resolveInitialTheme('bogus', true)).toBe('dark')
    expect(resolveInitialTheme('', false)).toBe('light')
  })
})

describe('resolveInitialAccent', () => {
  it('round-trips every preset', () => {
    for (const accent of ACCENTS) expect(resolveInitialAccent(accent)).toBe(accent)
  })

  it('defaults to lagoon for null or invalid values', () => {
    expect(resolveInitialAccent(null)).toBe('lagoon')
    expect(resolveInitialAccent('neon')).toBe('lagoon')
  })
})

describe('applyTheme', () => {
  it('adds .dark and data-accent for dark + preset', () => {
    applyTheme('dark', 'indigo')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.dataset.accent).toBe('indigo')
  })

  it('removes .dark and data-accent for light + lagoon', () => {
    applyTheme('dark', 'berry')
    applyTheme('light', 'lagoon')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(document.documentElement.dataset.accent).toBeUndefined()
  })
})

describe('useTheme', () => {
  it('initializes from the OS preference when nothing is stored', () => {
    stubSystemDark(true)
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
    expect(result.current.accent).toBe('lagoon')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('toggleTheme flips, applies, and persists', () => {
    stubSystemDark(false)
    const { result } = renderHook(() => useTheme())
    act(() => result.current.toggleTheme())
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    act(() => result.current.toggleTheme())
    expect(result.current.theme).toBe('light')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })

  it('setAccent applies data-accent and persists', () => {
    stubSystemDark(false)
    const { result } = renderHook(() => useTheme())
    act(() => result.current.setAccent('sky'))
    expect(result.current.accent).toBe('sky')
    expect(document.documentElement.dataset.accent).toBe('sky')
    expect(localStorage.getItem(ACCENT_STORAGE_KEY)).toBe('sky')
  })

  it('stored values beat the OS preference on init', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light')
    localStorage.setItem(ACCENT_STORAGE_KEY, 'amber')
    stubSystemDark(true)
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
    expect(result.current.accent).toBe('amber')
  })
})
