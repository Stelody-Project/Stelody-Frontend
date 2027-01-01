import { Link } from 'react-router'
import { useMemberDirectory } from '@/entities/member'
import { participantLabel, songPath, type Song } from '@/entities/song'
import { Artwork } from '@/shared/ui/artwork'

export const songListPageSize = 10

const memberSongTable = 'overflow-hidden rounded-xl border border-line'
const songRow =
  'grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 px-2.5 lg:gap-5 lg:px-4'
const memberSongRow = `${songRow} lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_100px]`
const catalogSongRow = `${songRow} lg:grid-cols-[minmax(0,3.6fr)_minmax(0,1fr)_100px]`
const memberSongTableHeader =
  'hidden bg-[#f8f9fd] [[data-theme=dark]_&]:bg-[#202331] py-3 text-[13px] text-muted lg:grid'
const memberSongTitleCell = 'flex min-w-0 items-center gap-2.5 lg:gap-5'
const memberSongThumbnail = 'aspect-video w-[94px] rounded-md lg:w-[104px]'

export function SongRows({
  songs,
  showThreeD = false,
  describeLinks = false,
}: {
  songs: readonly (Song & {
    videoVersion?: '3D' | 'STANDARD'
    threeDYoutubeId?: string | null
  })[]
  showThreeD?: boolean
  describeLinks?: boolean
}) {
  const row = describeLinks ? catalogSongRow : memberSongRow
  const members = useMemberDirectory(
    songs.some(({ participants }) => participants.length > 1),
  )
  return (
    <div
      className={`${memberSongTable} ${describeLinks ? 'border-[#e7eaf3] bg-white [[data-theme=dark]_&]:border-[#373c4e] [[data-theme=dark]_&]:bg-[#1b1e2b]' : ''}`}
    >
      <div aria-hidden="true" className={`${row} ${memberSongTableHeader}`}>
        <span>곡</span>
        <span>참여 멤버</span>
        <span>유형</span>
      </div>
      <ul
        className={`home-section-enter divide-y ${describeLinks ? 'divide-[#e7eaf3] [[data-theme=dark]_&]:divide-[#373c4e]' : 'divide-line'}`}
      >
        {songs.map((song) => {
          const isThreeD = song.videoVersion === '3D' || showThreeD
          const label = isThreeD
            ? '3D LIVE'
            : song.type === 'ORIGINAL'
              ? 'ORIGINAL'
              : 'COVER'
          const participants = participantLabel(song, members)
          const videoId = isThreeD
            ? describeLinks
              ? song.youtubeId
              : (song.threeDYoutubeId ?? song.youtubeId)
            : song.youtubeId
          return (
            <li key={videoId ?? song.id}>
              <article>
                <Link
                  to={songPath(
                    videoId ? { id: song.id, youtubeId: videoId } : song,
                  )}
                  aria-label={
                    describeLinks ? `${song.title} 상세 보기` : undefined
                  }
                  className={`${row} py-2.5 transition-colors hover:bg-surface focus-visible:bg-surface`}
                >
                  <div className={memberSongTitleCell}>
                    <Artwork
                      src={song.thumbnailUrl}
                      className={memberSongThumbnail}
                    />
                    <div className="min-w-0">
                      <h3
                        className={`truncate text-sm lg:text-[15px] ${describeLinks ? 'font-normal' : 'font-medium'}`}
                        title={song.title}
                      >
                        {song.title}
                      </h3>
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
              </article>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function SongRowsSkeleton({
  count = songListPageSize,
}: {
  count?: number
}) {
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
        {Array.from({ length: count }, (_, index) => (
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
