import type { Song } from '../api/requests'
import type { SongPage } from '@/shared/api/types'

export function uniqueSongs(pages: readonly Pick<SongPage, 'items'>[]): Song[] {
  const seen = new Set<string>()
  return pages.flatMap(({ items }) =>
    items.filter(({ id }) => {
      if (seen.has(id)) return false
      seen.add(id)
      return true
    }),
  )
}
