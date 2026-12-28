import { infiniteQueryOptions } from '@tanstack/react-query'
import { getSongs } from '@/entities/song'

export const songCatalogOptions = infiniteQueryOptions({
  queryKey: ['songs', 'latest', 'catalog'],
  initialPageParam: null as string | null,
  queryFn: ({ pageParam, signal }) =>
    getSongs(
      {
        mode: 'BROWSE',
        sort: 'LATEST',
        size: 20,
        ...(pageParam ? { cursor: pageParam } : {}),
      },
      signal,
    ),
  getNextPageParam: (last, _pages, _lastParam, pageParams) =>
    last.hasNext && last.nextCursor && !pageParams.includes(last.nextCursor)
      ? last.nextCursor
      : undefined,
})
