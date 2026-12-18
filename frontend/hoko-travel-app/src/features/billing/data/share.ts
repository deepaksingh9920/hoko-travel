/** Shares a link via the Web Share API, falling back to the clipboard. */
export async function shareInvoice(title: string, url: string): Promise<'shared' | 'copied'> {
  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      await navigator.share({ title, url })
      return 'shared'
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') throw err
    }
  }
  await navigator.clipboard.writeText(url)
  return 'copied'
}
