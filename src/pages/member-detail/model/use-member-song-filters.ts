import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  memberSongParams,
  readMemberSongFilters,
  type MemberSongFilters,
} from './song-filters'

const keys = [
  'type',
  'videoVersion',
  'multipleParticipants',
  'participation',
  'collaboration',
  'sort',
]

export function useMemberSongFilters(cleanLegacyUrl = false) {
  const location = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(location.search)
  const hasUrlFilters = keys.some((key) => params.has(key))
  const stored = location.state?.memberSongFilters
  const parsed = readMemberSongFilters(
    hasUrlFilters
      ? params
      : new URLSearchParams(typeof stored === 'string' ? stored : ''),
  )
  const cleaned = new URLSearchParams(params)
  for (const key of keys) cleaned.delete(key)
  const search = cleaned.toString()
  const legacy =
    hasUrlFilters && parsed.success
      ? memberSongParams(parsed.data).toString()
      : null

  useEffect(() => {
    if (!cleanLegacyUrl || legacy === null) return
    void navigate(
      { pathname: location.pathname, search, hash: location.hash },
      {
        replace: true,
        preventScrollReset: true,
        state: { ...location.state, memberSongFilters: legacy },
      },
    )
  }, [cleanLegacyUrl, legacy, location, navigate, search])

  function update(filters: MemberSongFilters) {
    const next = memberSongParams(filters).toString()
    if (
      !hasUrlFilters &&
      parsed.success &&
      memberSongParams(parsed.data).toString() === next
    )
      return
    void navigate(
      { pathname: location.pathname, search, hash: location.hash },
      {
        preventScrollReset: true,
        state: { ...location.state, memberSongFilters: next },
      },
    )
  }

  return { parsed, update }
}
