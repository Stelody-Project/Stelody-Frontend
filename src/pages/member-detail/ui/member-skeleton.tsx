import { useSearchParams } from 'react-router'
import { Button } from '@/shared/ui/button'
import {
  memberSongSelection,
  readMemberSongFilters,
} from '../model/song-filters'
import {
  memberCoverButton,
  memberDetailGrid,
  memberProfileArtwork,
  memberProfileCard,
  memberProfileCounts,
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

export function MemberSkeleton() {
  const [params] = useSearchParams()
  const filters = readMemberSongFilters(params)
  const showCoverFilters =
    filters.success && memberSongSelection(filters.data).activeType === 'COVER'

  return (
    <div
      role="status"
      aria-label="멤버 상세 불러오는 중"
      aria-busy="true"
      className={memberDetailGrid}
    >
      <div aria-hidden="true" className={memberProfileCard}>
        <div
          className={`${memberProfileArtwork} bg-line motion-safe:animate-pulse`}
        />
        <div className="flex w-full min-w-0 flex-col items-center gap-1 motion-safe:animate-pulse lg:items-start">
          <div className="h-[21px] w-16 rounded bg-line" />
          <div className="h-[42px] w-36 max-w-full rounded-lg bg-line" />
          <div className="mt-2.5 flex h-[30px] items-center gap-2.5">
            <div className="h-4 w-12 rounded bg-line" />
            <div className="size-[30px] rounded-full bg-line" />
            <div className="size-[30px] rounded-full bg-line" />
            <div className="size-[30px] rounded-full bg-line" />
          </div>
        </div>
        <div className={memberProfileCounts}>
          {['오리지널', '커버', '3D 라이브'].map((label) => (
            <div
              key={label}
              className="flex min-w-0 flex-col items-center gap-[3px] motion-safe:animate-pulse"
            >
              <div className="h-[33px] w-7 rounded bg-line lg:h-[39px]" />
              <div className="h-[18px] w-10 rounded bg-line" />
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className={memberSongsPanel}>
        <div className="h-[29px] w-24 rounded bg-line motion-safe:animate-pulse lg:h-[35px]" />
        <div className={`${memberSongTypeRow} motion-safe:animate-pulse`}>
          {memberSongTypes.map(([value, label]) => (
            <Button
              asChild
              key={value}
              className={`${memberSongTypeButton} bg-line text-transparent`}
            >
              <span>{label}</span>
            </Button>
          ))}
        </div>
        {showCoverFilters && (
          <div className="flex flex-wrap gap-2 motion-safe:animate-pulse">
            {['개인', '듀엣 및 단체'].map((label) => (
              <Button
                asChild
                key={label}
                className={`${memberCoverButton} bg-line text-transparent`}
              >
                <span>{label}</span>
              </Button>
            ))}
          </div>
        )}
        <MemberSongRowsSkeleton />
      </div>
    </div>
  )
}

export function MemberSongListSkeleton() {
  return (
    <div role="status" aria-label="노래 불러오는 중" aria-busy="true">
      <MemberSongRowsSkeleton />
    </div>
  )
}

function MemberSongRowsSkeleton() {
  return (
    <div aria-hidden="true" className={memberSongTable}>
      <div
        className={`${memberSongRow} ${memberSongTableHeader} motion-safe:animate-pulse`}
      >
        <div className="h-5 w-8 rounded bg-line" />
        <div className="h-5 w-16 rounded bg-line" />
        <div className="h-5 w-8 rounded bg-line" />
      </div>
      <ul className="divide-y divide-line">
        {Array.from({ length: memberSongPageSize }, (_, index) => (
          <li
            key={index}
            className={`${memberSongRow} py-2.5 motion-safe:animate-pulse`}
          >
            <div className={memberSongTitleCell}>
              <div className={`${memberSongThumbnail} shrink-0 bg-line`} />
              <div className="flex min-w-0 w-32 flex-col gap-1">
                <div className="h-5 w-full rounded bg-line" />
                <div className="h-[18px] w-2/3 rounded bg-line lg:hidden" />
              </div>
            </div>
            <div className="hidden h-5 w-20 max-w-full rounded bg-line lg:block" />
            <div className="h-[19px] w-12 rounded-[5px] bg-line" />
          </li>
        ))}
      </ul>
    </div>
  )
}
