import { playlistPath } from '@/entities/playlist'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { sessionOptions } from '@/shared/auth/session'
import { PlaylistNameForm } from '@/features/save-song'
import { PlaylistFormLayout } from './ui/playlist-form-layout'

export function PlaylistCreatePage() {
  const session = useQuery({ ...sessionOptions, refetchOnMount: false })
  const navigate = useNavigate()
  return (
    <PlaylistFormLayout>
      <h1 className="text-xl font-bold leading-[1.5]">새 플레이리스트</h1>
      {session.data && !session.isError && (
        <PlaylistNameForm
          key={session.data.id}
          userId={session.data.id}
          returnTo="/library/playlists/new"
          onCancel={() => void navigate('/library/playlists')}
          onDone={(playlist) =>
            void navigate(playlistPath(playlist), {
              replace: true,
            })
          }
        />
      )}
    </PlaylistFormLayout>
  )
}
