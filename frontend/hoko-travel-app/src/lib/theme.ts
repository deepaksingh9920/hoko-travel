import { useCallback, useEffect, useState } from 'react'

export const THEME_STORAGE_KEY = 'hoko_theme'
export const ACCENT_STORAGE_KEY = 'hoko_accent'

export type Theme = 'light' | 'dark'
export type Accent = 'lagoon' | 'indigo' | 'amber' | 'sky' | 'berry'

export const ACCENTS: readonly Accent[] = ['lagoon', 'indigo', 'amber', 'sky', 'berry']

export function resolveInitialTheme(stored: string | null, systemDark: boolean): Theme {
  if (stored === 'dark' || stored === 'light') return stored
  return systemDark ? 'dark' : 'light'
}

export function resolveInitialAccent(stored: string | null): Accent {
  return (ACCENTS as readonly string[]).includes(stored ?? '')
    ? (stored as Accent)
    : 'lagoon'
}

export function applyTheme(
  theme: Theme,
  accent: Accent,
  root: HTMLElement = document.documentElement,
): void {
  root.classList.toggle('dark', theme === 'dark')
  if (accent === 'lagoon') delete root.dataset.accent
  else root.dataset.accent = accent
}

function readKey(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeKey(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage unavailable (private mode etc.) — theme still applies for the session.
  }
}

function systemPrefersDark(): boolean {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
}

export function useTheme(): {
  theme: Theme
  accent: Accent
  toggleTheme: () => void
  setAccent: (accent: Accent) => void
} {
  const [theme, setTheme] = useState<Theme>(() =>
    resolveInitialTheme(readKey(THEME_STORAGE_KEY), systemPrefersDark()),
  )
  const [accent, setAccentState] = useState<Accent>(() =>
    resolveInitialAccent(readKey(ACCENT_STORAGE_KEY)),
  )

  useEffect(() => {
    applyTheme(theme, accent)
    writeKey(THEME_STORAGE_KEY, theme)
    writeKey(ACCENT_STORAGE_KEY, accent)
  }, [theme, accent])

  const toggleTheme = useCallback(
    () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    [],
  )
  const setAccent = useCallback((a: Accent) => setAccentState(a), [])

  return { theme, accent, toggleTheme, setAccent }
}
