import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Button } from '@/shared/ui/button'
import {
  catalogOptions,
  type CatalogArtist,
  type CatalogSort,
  type CatalogType,
} from '../api/catalog-api'
import { FlatCatalog } from './catalog-list'
import { CatalogSortMenu } from './catalog-sort'
import { CatalogMemberFilter } from './catalog-member-filter'
import { CatalogArtistFilter } from './catalog-artist-filter'

const songTypes = [
  ['ALL', '전체'],
  ['ORIGINAL', '오리지널'],
  ['COVER', '커버'],
  ['3D', '3D 라이브'],
] as const

export function SongCatalogPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(location.search)
  const typeParameter = params.get('type')
  const memberParameter = params.get('member')
  const sortParameter = params.get('sort')
  const hasFilterParams = ['type', 'member', 'sort'].some((key) =>
    params.has(key),
  )
  const stored = location.state?.catalogFilters
  const type =
    songTypes.find(
      ([value]) => value === (typeParameter ?? stored?.type),
    )?.[0] ?? 'ALL'
  const requestedSort = sortParameter ?? stored?.sort
  const sort: CatalogSort =
    requestedSort === 'OLDEST' || requestedSort === 'VIEWS'
      ? requestedSort
      : 'LATEST'
  const memberId = memberParameter ?? stored?.member ?? ''
  const storedArtist = stored?.artist
  const artist: CatalogArtist | null =
    type === 'COVER' &&
    typeof storedArtist?.id === 'string' &&
    typeof storedArtist?.name === 'string'
      ? storedArtist
      : null

  useEffect(() => {
    if (!hasFilterParams) return
    const clean = new URLSearchParams(location.search)
    for (const key of ['type', 'member', 'sort']) clean.delete(key)
    void navigate(
      {
        pathname: location.pathname,
        search: clean.toString(),
        hash: location.hash,
      },
      {
        replace: true,
        preventScrollReset: true,
        state: {
          ...location.state,
          catalogFilters: { type, sort, member: memberId, artist },
          catalogPage: 0,
        },
      },
    )
  }, [artist, hasFilterParams, location, memberId, navigate, sort, type])

  const options = catalogOptions(sort, type, memberId, artist?.id)
  const query = useInfiniteQuery(options)
  const total = query.data?.pages[0]?.totalCount

  function change(next: {
    sort?: CatalogSort
    type?: CatalogType
    member?: string
    artist?: CatalogArtist | null
  }) {
    const filters = { sort, type, member: memberId, artist, ...next }
    if (filters.type !== 'COVER') filters.artist = null
    if (
      filters.sort === sort &&
      filters.type === type &&
      filters.member === memberId &&
      filters.artist?.id === artist?.id
    )
      return
    void navigate(
      {
        pathname: location.pathname,
        search: location.search,
        hash: location.hash,
      },
      {
        preventScrollReset: true,
        state: { ...location.state, catalogFilters: filters, catalogPage: 0 },
      },
    )
  }

  return (
    <section
      aria-labelledby="catalog-title"
      className="flex min-w-0 flex-1 flex-col gap-3.5 bg-white px-4 pb-9 pt-6 lg:gap-4 lg:px-6 lg:pt-[30px] [[data-theme=dark]_&]:bg-bg"
    >
      <div className="flex min-h-11 items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 lg:gap-3">
          <h1
            id="catalog-title"
            className="text-[23px] font-bold leading-tight lg:text-[28px]"
          >
            전체 곡
          </h1>
          {total !== undefined && (
            <span className="rounded-lg bg-tint px-[9px] py-1 text-[13px] font-bold leading-5 text-brand lg:px-3 lg:py-[5px] lg:text-[15px] lg:leading-[23px]">
              총 {total.toLocaleString('ko-KR')}곡
            </span>
          )}
        </div>
      </div>
      <div
        role="group"
        aria-label="곡 유형"
        className="flex min-h-8 flex-wrap items-center gap-1.5 lg:min-h-[39px] lg:gap-2"
      >
        {songTypes.map(([value, label]) => (
          <Button
            key={value}
            aria-pressed={type === value}
            className={`min-h-0 cursor-pointer rounded-lg px-2 py-2 text-xs font-normal leading-[14px] lg:px-[18px] lg:py-2.5 lg:text-sm lg:leading-[17px] ${type === value ? 'border-0 bg-[#efeaff] text-brand [[data-theme=dark]_&]:bg-[#372f55]' : 'border border-[#e7eaf3] bg-[#f8f9fd] text-[#68748f] [[data-theme=dark]_&]:border-[#373c4e] [[data-theme=dark]_&]:bg-[#202331] [[data-theme=dark]_&]:text-[#a3a9c1]'}`}
            onClick={() => change({ type: value })}
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="flex items-center justify-end gap-2">
        {type === 'COVER' && (
          <CatalogArtistFilter
            key={artist?.id ?? ''}
            selected={artist}
            onChange={(artist) => change({ artist })}
          />
        )}
        <CatalogSortMenu
          sort={sort}
          onChange={(value) => change({ sort: value })}
        />
        <CatalogMemberFilter
          memberId={memberId}
          onChange={(member) => change({ member })}
        />
      </div>
      <FlatCatalog
        key={JSON.stringify(options.queryKey)}
        options={options}
        query={query}
      />
    </section>
  )
}
