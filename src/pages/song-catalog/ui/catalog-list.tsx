import { CatalogPagination } from './catalog-pagination'
import { scrollCatalogToTop } from './catalog-scroll'
import { useLocation, useNavigate } from 'react-router'
import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { uniqueSongs } from '@/entities/song'
import {
  SongRows,
  SongRowsSkeleton,
  songListPageSize,
} from '@/widgets/song-grid'
import { StatePanel } from '@/shared/ui/state-panel'
import { ApiError } from '@/shared/api/errors'
import { catalogOptions } from '../api/catalog-api'

const videoIdentity = (
  song: Parameters<typeof uniqueSongs>[0][number]['items'][number],
) => song.youtubeId ?? song.id

export function FlatCatalog({
  options,
  query,
}: {
  options: ReturnType<typeof catalogOptions>
  query: import('@tanstack/react-query').UseInfiniteQueryResult<
    import('@tanstack/react-query').InfiniteData<
      import('@/shared/api/types').SongPage
    >
  >
}) {
  const client = useQueryClient()
  const location = useLocation()
  const navigate = useNavigate()
  const [pendingPage, setPendingPage] = useState<number | null>(null)
  const pageSize = songListPageSize
  const songs = uniqueSongs(query.data?.pages ?? [], videoIdentity)
  const loadedPageCount = Math.ceil(songs.length / pageSize)
  const savedPage = Number(location.state?.catalogPage) || 0
  const restoring = Boolean(
    query.hasNextPage &&
    savedPage > 0 &&
    songs.length < (savedPage + 1) * pageSize,
  )
  const { fetchNextPage, isFetching, isError } = query

  useEffect(() => {
    if (restoring && !isFetching && !isError)
      void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage, isError, isFetching, restoring])

  const page = Math.min(savedPage, Math.max(0, loadedPageCount - 1))
  const pageCount = query.hasNextPage
    ? Math.max(
        loadedPageCount + 1,
        Math.ceil((query.data?.pages[0]?.totalCount ?? 0) / pageSize),
      )
    : loadedPageCount
  const changed =
    query.error instanceof ApiError &&
    query.error.code === 'VIEW_PUBLICATION_CHANGED'

  function savePage(target: number) {
    void navigate(location, {
      replace: true,
      preventScrollReset: true,
      state: { ...location.state, catalogPage: target },
    })
  }

  async function selectPage(target: number) {
    if (
      target < 0 ||
      target >= pageCount ||
      pendingPage !== null ||
      target === page
    )
      return
    let data = query.data
    let hasNext = query.hasNextPage
    if (target >= loadedPageCount) {
      setPendingPage(target)
      try {
        while (
          uniqueSongs(data?.pages ?? [], videoIdentity).length <=
            target * pageSize &&
          hasNext
        ) {
          const previousCount = data?.pages.length ?? 0
          const result = await query.fetchNextPage({ cancelRefetch: false })
          if (
            result.isError ||
            !result.data ||
            result.data.pages.length <= previousCount
          ) {
            setFailedPage(target)
            return
          }
          data = result.data
          hasNext = result.hasNextPage
        }
      } finally {
        setPendingPage(null)
      }
    }
    if (
      uniqueSongs(data?.pages ?? [], videoIdentity).length <=
      target * pageSize
    )
      return
    savePage(target)
    scrollCatalogToTop()
  }

  const [failedPage, setFailedPage] = useState<number | null>(null)
  const retry = () => {
    if (changed) {
      savePage(0)
      setFailedPage(null)
      void client.resetQueries({ queryKey: options.queryKey, exact: true })
      return
    }
    if (restoring) {
      void fetchNextPage({ cancelRefetch: false })
      return
    }
    if (query.isFetchNextPageError && failedPage !== null)
      void selectPage(failedPage)
    else void query.refetch()
  }

  return (
    <section aria-label="전체곡 목록" className="flex min-w-0 flex-col gap-6">
      {query.isPending || (restoring && !isError) ? (
        <div role="status" aria-label="노래 불러오는 중" aria-busy="true">
          <SongRowsSkeleton count={5} />
        </div>
      ) : !query.data && query.isError ? (
        <div className="py-12">
          <StatePanel title="노래를 불러오지 못했습니다" onRetry={retry} />
        </div>
      ) : songs.length === 0 ? (
        <div className="py-12">
          <StatePanel title="아직 공개된 노래가 없습니다" />
        </div>
      ) : (
        <SongRows
          describeLinks
          songs={songs.slice(page * pageSize, (page + 1) * pageSize)}
        />
      )}
      {query.isError && query.data && (
        <StatePanel
          title="노래를 더 불러오지 못했습니다"
          description={
            changed
              ? '조회수 집계가 갱신되었습니다. 다시 시도하면 첫 페이지부터 불러옵니다.'
              : '이미 불러온 목록은 유지됩니다.'
          }
          onRetry={retry}
        />
      )}
      <CatalogPagination
        page={page}
        pageCount={pageCount}
        busy={restoring || pendingPage !== null}
        onSelect={(target) => void selectPage(target)}
      />
    </section>
  )
}
