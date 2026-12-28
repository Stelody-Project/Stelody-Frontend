import { useMediaQuery } from '@/shared/lib/use-media-query'
import type { Song } from '@/entities/song'
import { Carousel } from '@/shared/ui/carousel'
import { HomeSongGrid } from './home-song-grid'

export function HomeSongCarousel({
  songs,
  label,
}: {
  songs: readonly Song[]
  label: string
}) {
  const desktop = useMediaQuery('(min-width:1024px)')
  const pageSize = 6
  return (
    <Carousel
      key={String(desktop)}
      label={label}
      layout="home"
      scrollable
      itemsPerPage={desktop ? pageSize : undefined}
      itemCount={songs.length}
      pages={Array.from(
        { length: Math.ceil(songs.length / pageSize) },
        (_, index) => (
          <HomeSongGrid
            key={index}
            songs={songs.slice(index * pageSize, (index + 1) * pageSize)}
          />
        ),
      )}
    />
  )
}
