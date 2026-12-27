import { Link } from 'react-router'
import {
  isThreeDVideo,
  selectedSongVideo,
  videoThumbnail,
  type SongDetail,
} from '@/features/songs/detail-queries'
import { isYoutubeId, songPath } from '@/features/songs/song-path'
import { participantLabel } from '@/features/songs/participant-label'
import type { MemberCard } from '@/shared/api/types'
import { Artwork } from '@/shared/ui/artwork'
import chevron from '@/shared/assets/song-detail/chevron-right.svg'

export function SongVersionLink({
  detail,
  members,
}: {
  detail: SongDetail
  members: readonly MemberCard[] | undefined
}) {
  const current = selectedSongVideo(detail)
  const threeD = isThreeDVideo(detail)
  const alternative = (detail.videos ?? []).find(
    (video) =>
      video.id !== current.id &&
      video.embeddable &&
      isYoutubeId(video.youtubeId) &&
      (threeD
        ? video.videoVersion === 'STANDARD'
        : video.videoVersion === '3D'),
  )
  if (!alternative) return null
  const title = threeD ? '오리지널 영상' : '3D 라이브'
  const version = threeD
    ? detail.song.type === 'ORIGINAL'
      ? '오리지널'
      : '커버'
    : '3D 라이브'
  return (
    <section
      aria-labelledby="song-version-title"
      className="grid min-w-0 gap-3"
    >
      <h2
        id="song-version-title"
        className="text-[17px] font-bold leading-[1.2] md:text-xl"
      >
        {title}
      </h2>
      <Link
        to={songPath({ id: detail.song.id, youtubeId: alternative.youtubeId })}
        aria-label={`${detail.song.title} ${title} 상세 보기`}
        className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface p-3 motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-[1.01] md:gap-5 md:px-5 md:py-4"
      >
        <Artwork
          src={videoThumbnail(detail, alternative)}
          className="aspect-video w-[104px] rounded-lg md:w-40"
        />
        <div className="grid min-w-0 flex-1 gap-[5px]">
          <h3 className="text-[15px] font-bold wrap-anywhere md:text-lg">
            {detail.song.title}
          </h3>
          <p className="text-xs text-muted wrap-anywhere md:text-sm">
            {participantLabel(detail.song, members)} · {version}
          </p>
        </div>
        <img src={chevron} alt="" className="shrink-0" />
      </Link>
    </section>
  )
}
