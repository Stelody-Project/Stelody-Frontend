import { Button } from '@/shared/ui/button'

const pageButton =
  'size-9 cursor-pointer rounded-lg disabled:cursor-not-allowed'

export function CatalogPagination({
  page,
  pageCount,
  busy,
  onSelect,
  label = '곡 목록 페이지',
}: {
  page: number
  pageCount: number
  busy: boolean
  onSelect: (page: number) => void
  label?: string
}) {
  const firstButton = Math.max(0, Math.min(page - 2, pageCount - 5))
  return (
    pageCount > 1 && (
      <nav
        aria-label={label}
        aria-busy={busy}
        className="flex flex-wrap justify-center gap-2 py-1 lg:gap-2.5"
      >
        <Button
          size="icon"
          className={pageButton}
          aria-label="이전 페이지"
          disabled={page === 0 || busy}
          onClick={() => void onSelect(page - 1)}
        >
          ‹
        </Button>
        {Array.from({ length: Math.min(5, pageCount) }, (_, index) => {
          const target = firstButton + index
          return (
            <Button
              key={target}
              size="icon"
              className={pageButton}
              variant={page === target ? 'primary' : 'secondary'}
              aria-label={`${target + 1} 페이지`}
              aria-current={page === target ? 'page' : undefined}
              disabled={busy}
              onClick={() => void onSelect(target)}
            >
              {target + 1}
            </Button>
          )
        })}
        <Button
          size="icon"
          className={pageButton}
          aria-label="다음 페이지"
          disabled={page >= pageCount - 1 || busy}
          onClick={() => void onSelect(page + 1)}
        >
          ›
        </Button>
      </nav>
    )
  )
}
