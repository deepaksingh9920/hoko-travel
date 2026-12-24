import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import process from 'node:process'
import { describe, expect, it } from 'vitest'

const SRC_DIR = join(process.cwd(), 'src')
const MAX_LINES = 200
const CODE_EXTENSIONS = ['.ts', '.tsx', '.css']

function collectCodeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry: string) => {
    const fullPath = join(dir, entry)
    if (statSync(fullPath).isDirectory()) {
      return collectCodeFiles(fullPath)
    }
    return CODE_EXTENSIONS.some((ext) => entry.endsWith(ext)) ? [fullPath] : []
  })
}

describe('file size limit', () => {
  it('keeps every source file at or under 200 lines', () => {
    // Vendor-generated shadcn primitives (components/ui) are exempt — the limit guards hand-written code.
    const offenders = collectCodeFiles(SRC_DIR)
      .map((f) => f.replaceAll('\\', '/'))
      .filter((f) => !f.includes('/components/ui/'))
      .map((file) => ({
        file: relative(process.cwd(), file),
        lines: readFileSync(file, 'utf8').split('\n').length,
      }))
      .filter(({ lines }) => lines > MAX_LINES)

    expect(offenders).toEqual([])
  })
})
