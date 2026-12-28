import { useQuery } from '@tanstack/react-query'
import { sessionOptions } from '@/shared/auth/session'
import { HomeNews } from './home-news'
import { HomeLibrary } from './home-library'
import { LatestSongs } from './latest-songs'
import { TrendingPanel } from './trending-panel'
import { Recommendations } from './recommendations'

export function HomePage() {
  const { data: user } = useQuery({
    ...sessionOptions,
    refetchOnMount: false,
    retryOnMount: false,
  })

  return (
    <>
      <h1 className="sr-only">Stelody 메인</h1>
      <HomeNews />
      <div className="flex min-w-0 flex-col gap-8 pt-6 pb-10 md:gap-10">
        <TrendingPanel />
        {user && <HomeLibrary key={user.id} userId={user.id} />}
        <LatestSongs />
        <Recommendations />
      </div>
    </>
  )
}
