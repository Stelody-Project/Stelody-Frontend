import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/client'
import type { ApiSchemas } from '@/shared/api/types'
import { isYoutubeId } from '@/entities/song'

type SongDetailResponse = ApiSchemas['com.stelody.song.dto.SongDtos.Detail']
export type SongVideoVersion = SongDetailResponse['representativeVideo'] & {
  publishedAt?: string | null
  viewCount?: number | null
  viewsObservedAt?: string | null
  videoVersion?: 'STANDARD' | '3D'
}
export type SongDetail = SongDetailResponse & {
  videos?: SongVideoVersion[]
  selectedVideo?: SongVideoVersion
}
export const selectedSongVideo = (detail: SongDetail): SongVideoVersion =>
  detail.selectedVideo ?? detail.representativeVideo

export const isThreeDVideo = (detail: SongDetail) => {
  const video = selectedSongVideo(detail)
  return video.videoVersion === '3D'
}

export const videoThumbnail = (detail: SongDetail, video: SongVideoVersion) =>
  video.id === detail.representativeVideo.id
    ? detail.song.thumbnailUrl
    : isYoutubeId(video.youtubeId)
      ? `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`
      : detail.song.thumbnailUrl

export const songDetailOptions = (id: string) =>
  queryOptions({
    queryKey: ['songs', 'detail', id],
    queryFn: ({ signal }) =>
      apiClient.request<SongDetail>(
        `/songs/${isYoutubeId(id) ? 'by-youtube/' : ''}${encodeURIComponent(id)}`,
        { signal },
      ),
  })

export type SongMilestones =
  ApiSchemas['com.stelody.milestone.MilestoneDtos.History']
export const songMilestonesOptions = (id: string, youtubeId: string) =>
  infiniteQueryOptions({
    queryKey: ['songs', 'detail', id, 'milestones', youtubeId],
    initialPageParam: null as string | null,
    queryFn: ({ signal, pageParam }) => {
      const params = new URLSearchParams({ size: '20', youtubeId })
      if (pageParam) params.set('cursor', pageParam)
      return apiClient.request<SongMilestones>(
        `/songs/${encodeURIComponent(id)}/milestones?${params}`,
        { signal, cache: 'no-store' },
      )
    },
    getNextPageParam: (last) =>
      last.hasNext ? (last.nextCursor ?? undefined) : undefined,
  })
