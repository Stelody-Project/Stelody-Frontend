import { useState } from 'react'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { memberSongsOptions } from '../api/queries'
import { useMemberDirectory } from '@/entities/member'
import {
  defaultMemberSongFilters,
  memberSongParams,
  memberSongSelection,
  readMemberSongFilters,
  type MemberSongFilters,
} from '../model/song-filters'
import { participantLabel } from '@/entities/song'
import { songPath } from '@/entities/song'
import { ApiError } from '@/shared/api/errors'
import { Artwork } from '@/shared/ui/artwork'
import { Button } from '@/shared/ui/button'
import { StatePanel } from '@/shared/ui/state-panel'
import {
  memberCoverButton,
  memberSongPageSize,
  memberSongRow,
  memberSongTable,
  memberSongTableHeader,
  memberSongThumbnail,
  memberSongTitleCell,
  memberSongTypeButton,
  memberSongTypeRow,
  memberSongTypes,
  memberSongsPanel,
} from './member-detail-layout'
import { MemberSongListSkeleton } from './member-skeleton'

function useMemberSongsQuery(
  memberId: string,
  filters: MemberSongFilters,
  enabled: boolean,
) {
  return useInfiniteQuery({
    ...memberSongsOptions(memberId, filters, memberSongPageSize),
    enabled,
  })
}

export function MemberSongs({ memberId }: { memberId: string }) {
  const [params, setParams] = useSearchParams()
  const parsed = readMemberSongFilters(params)
  const filters = parsed.success ? parsed.data : defaultMemberSongFilters
  const { activeType, participation } = memberSongSelection(filters)
  const selectedFilters =
    activeType === 'COVER' ? { ...filters, type: 'COVER' as const } : filters
  const query = useMemberSongsQuery(memberId, selectedFilters, parsed.success)
  const total = query.data?.pages[0]?.totalCount
  if (!parsed.success) {
    return (
      <StatePanel
        title="곡 조회 조건이 올바르지 않습니다"
        onRetry={() =>
          setParams(new URLSearchParams(), { preventScrollReset: true })
        }
      />
    )
  }
  const update = (next: MemberSongFilters) =>
    setParams(memberSongParams(next), { preventScrollReset: true })
  return (
    <section
      aria-label="멤버 곡 목록"
      className={`home-section-enter ${memberSongsPanel}`}
    >
      <div className="flex flex-wrap items-center gap-2 lg:gap-3">
        <h2
          id="member-songs-title"
          className="text-[23px] font-bold leading-tight lg:text-[28px]"
        >
          {memberSongTypes.find(([value]) => value === activeType)?.[1]} 곡
        </h2>
        {total !== undefined && (
          <span className="rounded-lg bg-tint px-2.5 py-1 text-[13px] font-semibold text-brand">
            총 {total.toLocaleString('ko-KR')}곡
          </span>
        )}
      </div>
      <div role="group" aria-label="참여곡 유형" className={memberSongTypeRow}>
        {memberSongTypes.map(([value, label]) => {
          const selected = activeType === value
          const next: MemberSongFilters = {
            sort: filters.sort,
            type: value === '3D' ? 'ALL' : value,
            multipleParticipants:
              value === 'COVER' && participation === 'MULTIPLE',
            ...(value === 'COVER' ? { participation } : {}),
            ...(value === '3D' ? { videoVersion: '3D' } : {}),
          }
          return (
            <Button
              key={value}
              aria-pressed={selected}
              className={`${memberSongTypeButton} cursor-pointer ${selected ? 'border-transparent bg-tint text-brand' : 'border border-line bg-bg text-muted'}`}
              onClick={() => update(next)}
            >
              {label}
            </Button>
          )
        })}
      </div>
      {activeType === 'COVER' && (
        <div
          role="group"
          aria-label="커버 참여 인원"
          className="flex flex-wrap gap-2"
        >
          {(
            [
              ['SOLO', '개인'],
              ['MULTIPLE', '듀엣 및 단체'],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              aria-pressed={participation === value}
              className={`${memberCoverButton} cursor-pointer ${participation === value ? 'bg-tint text-brand' : 'border border-line bg-bg text-muted'}`}
              onClick={() => {
                const next = participation === value ? 'ALL' : value
                update({
                  type: 'COVER',
                  sort: filters.sort,
                  participation: next,
                  multipleParticipants: next === 'MULTIPLE',
                })
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
      <MemberSongList
        key={memberSongParams(filters).toString()}
        memberId={memberId}
        filters={selectedFilters}
        query={query}
      />
    </section>
  )
}

function MemberSongList({
  memberId,
  filters,
  query,
}: {
  memberId: string
  filters: MemberSongFilters
  query: ReturnType<typeof useMemberSongsQuery>
}) {
  const [requestedPage, setRequestedPage] = useState(0)
  const [loadingPage, setLoadingPage] = useState(false)
  const [failedPage, setFailedPage] = useState<number | null>(null)
  const client = useQueryClient()
  const options = memberSongsOptions(memberId, filters, memberSongPageSize)
  const pages = query.data?.pages ?? []
  const page = Math.min(requestedPage, Math.max(0, pages.length - 1))
  const songs = pages[page]?.items ?? []
  const total = pages[0]?.totalCount ?? 0
  const pageCount = Math.ceil(total / memberSongPageSize)
  const firstButton = Math.max(0, Math.min(page - 2, pageCount - 5))
  const members = useMemberDirectory(
    songs.some(({ participants }) => participants.length > 1),
  )
  const retry = () => {
    if (
      query.error instanceof ApiError &&
      ['VIEW_PUBLICATION_CHANGED', 'INVALID_CATALOG_QUERY'].includes(
        query.error.code ?? '',
      )
    ) {
      setRequestedPage(0)
      setFailedPage(null)
      void client.resetQueries({ queryKey: options.queryKey, exact: true })
      return
    }
    void (query.isFetchNextPageError
      ? selectPage(failedPage ?? page + 1)
      : query.refetch())
  }
  async function selectPage(target: number) {
    if (target < 0 || target >= pageCount || loadingPage) return
    let loaded = pages.length
    let hasNext = query.hasNextPage
    if (target >= loaded) {
      setLoadingPage(true)
      try {
        while (target >= loaded && hasNext) {
          const result = await query.fetchNextPage({ cancelRefetch: false })
          const count = result.data?.pages.length ?? 0
          if (result.isError || count <= loaded) {
            setFailedPage(target)
            return
          }
          loaded = count
          hasNext = result.hasNextPage
        }
      } finally {
        setLoadingPage(false)
      }
    }
    if (target < loaded) {
      setRequestedPage(target)
      setFailedPage(null)
      if (target !== page) {
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
            .matches
            ? 'instant'
            : 'smooth',
        })
      }
    }
  }
  if (query.isPending) return <MemberSongListSkeleton />
  if (query.isError && !query.data)
    return <StatePanel title="노래를 불러오지 못했어요" onRetry={retry} />
  if (!songs.length)
    return <StatePanel title="조건에 맞는 공개 곡이 없습니다" />
  return (
    <>
      <div className={memberSongTable}>
        <div
          aria-hidden="true"
          className={`${memberSongRow} ${memberSongTableHeader}`}
        >
          <span>곡</span>
          <span>참여 멤버</span>
          <span>유형</span>
        </div>
        <ul className="home-section-enter divide-y divide-line">
          {songs.map((song) => {
            const isThreeD =
              song.videoVersion === '3D' || filters.videoVersion === '3D'
            const label = isThreeD
              ? '3D LIVE'
              : song.type === 'ORIGINAL'
                ? 'ORIGINAL'
                : 'COVER'
            const participants = participantLabel(song, members)
            const videoId = isThreeD
              ? (song.threeDYoutubeId ?? song.youtubeId)
              : song.youtubeId
            return (
              <li key={song.id}>
                <Link
                  to={songPath(
                    videoId ? { id: song.id, youtubeId: videoId } : song,
                  )}
                  className={`${memberSongRow} py-2.5 transition-colors hover:bg-surface focus-visible:bg-surface`}
                >
                  <div className={memberSongTitleCell}>
                    <Artwork
                      src={song.thumbnailUrl}
                      className={memberSongThumbnail}
                    />
                    <div className="min-w-0">
                      <p
                        className="truncate text-sm font-medium lg:text-[15px]"
                        title={song.title}
                      >
                        {song.title}
                      </p>
                      <p
                        className="mt-1 truncate text-xs text-muted lg:hidden"
                        title={participants}
                      >
                        {participants}
                      </p>
                    </div>
                  </div>
                  <span
                    className="hidden truncate text-[13px] text-muted lg:block"
                    title={participants}
                  >
                    {participants}
                  </span>
                  <span
                    className={`w-fit whitespace-nowrap rounded-[5px] px-1.5 py-0.5 text-[10px] font-medium ${label === 'COVER' ? 'text-ink' : 'bg-tint text-brand'}`}
                  >
                    {label}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
      <p role="status" className="sr-only">
        {page * memberSongPageSize + 1}–
        {page * memberSongPageSize + songs.length} / 전체{' '}
        {total.toLocaleString('ko-KR')}곡
      </p>
      {pageCount > 1 && (
        <nav
          aria-label="곡 목록 페이지"
          className="flex flex-wrap justify-center gap-2 py-1 lg:gap-2.5"
        >
          <Button
            size="icon"
            className="size-9 cursor-pointer rounded-lg disabled:cursor-not-allowed"
            aria-label="이전 페이지"
            disabled={page === 0 || loadingPage}
            onClick={() => void selectPage(page - 1)}
          >
            ‹
          </Button>
          {Array.from({ length: Math.min(5, pageCount) }, (_, index) => {
            const target = firstButton + index
            return (
              <Button
                key={target}
                size="icon"
                variant={page === target ? 'primary' : 'secondary'}
                className="size-9 cursor-pointer rounded-lg disabled:cursor-not-allowed"
                aria-label={`${target + 1} 페이지`}
                aria-current={page === target ? 'page' : undefined}
                disabled={loadingPage}
                onClick={() => void selectPage(target)}
              >
                {target + 1}
              </Button>
            )
          })}
          <Button
            size="icon"
            className="size-9 cursor-pointer rounded-lg disabled:cursor-not-allowed"
            aria-label="다음 페이지"
            disabled={page >= pageCount - 1 || loadingPage}
            onClick={() => void selectPage(page + 1)}
          >
            ›
          </Button>
        </nav>
      )}
      {query.isError && (
        <StatePanel title="노래를 더 불러오지 못했습니다" onRetry={retry} />
      )}
    </>
  )
}
