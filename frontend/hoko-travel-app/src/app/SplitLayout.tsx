import { useEffect, type ReactElement } from 'react'
import { useParams } from 'react-router-dom'

/**
 * Master–detail partition: list left (40%) + detail right (60%) on large
 * screens; on small screens the detail replaces the list as a full page.
 */
export function SplitLayout({ list, detail, param }: { list: ReactElement; detail: ReactElement; param: string }) {
  const params = useParams()
  const hasDetail = !!params[param]

  useEffect(() => {
    if (hasDetail && !window.matchMedia?.('(min-width: 1024px)').matches) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
  }, [hasDetail, params[param]])

  return (
    <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [&>*]:min-w-0">
      <div className={hasDetail ? 'hidden min-w-0 lg:sticky lg:top-3 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto @container' : 'min-w-0 @container'}>{list}</div>
      {hasDetail && <div key={params[param]} className="min-w-0 [&>*]:min-w-0">{detail}</div>}
    </div>
  )
}
