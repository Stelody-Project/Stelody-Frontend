import type { Song } from '../api/requests'
import type { SongPage } from '@/shared/api/types'

export function uniqueSongs(
  pages: readonly Pick<SongPage, 'items'>[],
  identity: (song: Song) => string = (song) => song.id,
): Song[] {
  const seen = new Set<string>()
  return pages.flatMap(({ items }) =>
    items.filter((song) => {
      const id = identity(song)
      if (seen.has(id)) return false
      seen.add(id)
      return true
    }),
  )
}
