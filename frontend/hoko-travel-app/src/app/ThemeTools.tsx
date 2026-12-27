import { Moon, Sun } from 'lucide-react'
import { ACCENTS, useTheme, type Accent } from '@/lib/theme'
import { cn } from '@/lib/utils'

const LABELS: Record<Accent, string> = {
  lagoon: 'Lagoon Teal',
  indigo: 'Midnight Indigo',
  amber: 'Marigold Amber',
  sky: 'Ocean Sky',
  berry: 'Hibiscus Berry',
}

const SWATCHES: Record<Accent, string> = {
  lagoon: 'bg-[var(--lagoon-700)]',
  indigo: 'bg-[var(--indigo-700)]',
  amber: 'bg-[var(--amber-700)]',
  sky: 'bg-[var(--sky-700)]',
  berry: 'bg-[var(--berry-700)]',
}

export function ThemeTools({ forceSwatches = false }: { forceSwatches?: boolean }) {
  const { theme, accent, toggleTheme, setAccent } = useTheme()
  const toggleLabel = theme === 'dark' ? 'Toggle light mode' : 'Toggle dark mode'

  return (
    <div className="flex items-center gap-2">
      <div className={forceSwatches ? 'flex items-center gap-0.5' : 'hidden items-center gap-0.5 min-[1101px]:flex'}>
        {ACCENTS.map((id) => (
          <button
            key={id}
            type="button"
            aria-label={LABELS[id]}
            aria-pressed={accent === id}
            onClick={() => setAccent(id)}
            className="flex size-11 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-4 rounded-full border-2 border-background',
                SWATCHES[id],
                accent === id && 'ring-2 ring-foreground/50 ring-offset-2 ring-offset-background',
              )}
            />
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label={toggleLabel}
        onClick={toggleTheme}
        className="flex size-11 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm transition-[transform,background-color] duration-150 [transition-timing-function:cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none hover:bg-muted active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
      </button>
    </div>
  )
}
