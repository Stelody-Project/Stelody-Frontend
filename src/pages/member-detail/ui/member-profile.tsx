import { useInfiniteQuery } from '@tanstack/react-query'
import { memberThreeDCountOptions } from '../api/queries'
import type { MemberDetail } from '../api/queries'
import { externalUrl } from '@/shared/lib/external-url'
import { Artwork } from '@/shared/ui/artwork'
import youtubeIcon from '@/shared/assets/social/member-youtube.svg'
import chzzkIcon from '@/shared/assets/social/member-chzzk.svg'
import xLogo from '@/shared/assets/social/member-x.svg'
import {
  memberProfileArtwork,
  memberProfileCard,
  memberProfileCounts,
} from './member-detail-layout'

export function MemberProfile({ detail }: { detail: MemberDetail }) {
  const { member, channels } = detail
  const threeD = useInfiniteQuery(memberThreeDCountOptions(member.id))
  const links = [
    ...channels.map((channel) => ({
      kind: 'youtube',
      label:
        channels.length === 1 ? '공식 YouTube' : `YouTube · ${channel.name}`,
      url: channel.url,
    })),
    { kind: 'chzzk', label: '치지직 채널', url: member.chzzkUrl },
    { kind: 'x', label: 'X', url: member.xUrl },
  ].flatMap(({ kind, label, url }) => {
    const href = url ? externalUrl(url) : undefined
    return href ? [{ kind, label, href }] : []
  })
  return (
    <section
      aria-labelledby="member-name"
      className={`home-section-enter ${memberProfileCard}`}
    >
      <Artwork
        src={member.profileImageUrl}
        avatar
        className={memberProfileArtwork}
      />
      <div className="flex w-full min-w-0 flex-col gap-1">
        {(member.activityStatus === 'GRADUATED' || member.unitName) && (
          <p className="break-words text-sm text-brand">
            {member.activityStatus === 'GRADUATED'
              ? 'GRADUATE'
              : member.unitName}
          </p>
        )}
        <h1
          id="member-name"
          className="break-words text-[28px] font-bold leading-[1.5]"
        >
          {member.name}
          {member.activityStatus === 'GRADUATED' && (
            <span className="sr-only"> (졸업)</span>
          )}
        </h1>
        {links.length > 0 && (
          <div
            className="mt-2.5 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start"
            aria-label="공식 채널 링크"
          >
            <span className="text-[13px] text-muted">공식 채널</span>
            {links.map(({ kind, label, href }) => (
              <a
                key={`${label}-${href}`}
                href={href}
                aria-label={label}
                title={label}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex size-[30px] shrink-0 items-center justify-center overflow-hidden rounded-full transition-opacity hover:opacity-75"
              >
                <img
                  src={
                    kind === 'youtube'
                      ? youtubeIcon
                      : kind === 'chzzk'
                        ? chzzkIcon
                        : xLogo
                  }
                  alt=""
                  width={30}
                  height={30}
                />
              </a>
            ))}
          </div>
        )}
      </div>
      <dl aria-label="공개 곡 수" className={memberProfileCounts}>
        {(
          [
            ['오리지널', member.songCounts.originals],
            ['커버', member.songCounts.covers],
            ['3D 라이브', threeD.data],
          ] as const
        ).map(([label, count]) => (
          <div key={label} className="flex min-w-0 flex-col gap-[3px]">
            <dt className="order-2 text-xs text-muted">{label}</dt>
            <dd className="text-[22px] font-bold tabular-nums lg:text-[26px]">
              {count?.toLocaleString('ko-KR') ?? '–'}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
