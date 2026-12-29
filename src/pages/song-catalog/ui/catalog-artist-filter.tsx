import * as Popover from '@radix-ui/react-popover'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { catalogArtistsOptions, type CatalogArtist } from '../api/catalog-api'
import {
  catalogFilterOptionClass,
  catalogFilterPopoverClass,
} from './catalog-filter-styles'

export function CatalogArtistFilter({
  selected,
  onChange,
}: {
  selected: CatalogArtist | null
  onChange: (artist: CatalogArtist | null) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState(false)
  const field = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const options = useRef<HTMLDivElement>(null)
  const value = draft ?? selected?.name ?? ''
  const term = draft?.trim() ?? ''
  const open = expanded && !!term
  const results = useQuery({
    ...catalogArtistsOptions(search),
    enabled: open && !!search && term === search,
  })

  useEffect(() => {
    if (!open || !term || search === term) return
    const timer = window.setTimeout(() => setSearch(term), 250)
    return () => window.clearTimeout(timer)
  }, [open, search, term])

  function select(artist: CatalogArtist) {
    setDraft(null)
    setExpanded(false)
    onChange(artist)
  }

  return (
    <Popover.Root open={open} onOpenChange={setExpanded}>
      <Popover.Anchor asChild>
        <div
          ref={field}
          className="mr-auto flex h-[34px] w-full max-w-[202px] min-w-0 items-center gap-2 rounded-lg border border-[#e7eaf3] bg-[#f8f9fd] px-3 text-[#68748f] lg:h-[38px] lg:max-w-[300px] [[data-theme=dark]_&]:border-[#373c4e] [[data-theme=dark]_&]:bg-[#202331] [[data-theme=dark]_&]:text-[#a3a9c1]"
        >
          <svg
            className="shrink-0"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <circle cx="7" cy="7" r="4" />
            <path d="m10 10 3 3" />
          </svg>
          <input
            ref={input}
            aria-label="원곡 가수 검색"
            aria-expanded={open}
            role="combobox"
            aria-autocomplete="list"
            aria-controls={open ? 'catalog-artist-options' : undefined}
            placeholder="원곡 가수 검색"
            maxLength={200}
            value={value}
            onFocus={(event) => {
              if (draft === null && selected) event.target.select()
              if (term) setExpanded(true)
            }}
            onChange={(event) => {
              setDraft(event.target.value)
              setExpanded(true)
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return
              if (event.key === 'ArrowDown' && open) {
                const first =
                  options.current?.querySelector<HTMLButtonElement>('button')
                if (first) {
                  event.preventDefault()
                  first.focus()
                }
              }
              if (event.key === 'Enter' && term) {
                event.preventDefault()
                setSearch(term)
                setExpanded(true)
              }
            }}
            className={`min-w-0 flex-1 bg-transparent text-[13px] placeholder:text-current lg:text-sm ${draft === null && selected ? 'font-semibold text-brand' : ''}`}
          />
          {value && (
            <button
              type="button"
              aria-label="원곡 가수 검색어 지우기"
              className="shrink-0 cursor-pointer"
              onClick={() => {
                setDraft(null)
                setSearch('')
                setExpanded(false)
                onChange(null)
                input.current?.focus()
              }}
            >
              ×
            </button>
          )}
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          className={catalogFilterPopoverClass}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (
              event.target instanceof Node &&
              field.current?.contains(event.target)
            )
              event.preventDefault()
          }}
        >
          {term !== search || results.isPending ? (
            <p role="status" className="px-3 py-2">
              검색 중…
            </p>
          ) : results.isError ? (
            <p role="status" className="px-3 py-2">
              원곡 가수를 불러오지 못했습니다
            </p>
          ) : !results.data?.length ? (
            <p role="status" className="px-3 py-2">
              일치하는 원곡 가수가 없습니다
            </p>
          ) : null}
          <div
            id="catalog-artist-options"
            ref={options}
            role="listbox"
            aria-label="원곡 가수 검색 결과"
            className="max-h-56 overflow-auto"
            onKeyDown={(event) => {
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
              const rows = Array.from(
                event.currentTarget.querySelectorAll('button'),
              )
              const current = rows.findIndex(
                (row) => row === document.activeElement,
              )
              const next = current + (event.key === 'ArrowDown' ? 1 : -1)
              event.preventDefault()
              if (next < 0) input.current?.focus()
              else rows[next]?.focus()
            }}
          >
            {term === search &&
              results.data?.map((artist) => (
                <button
                  key={artist.id}
                  type="button"
                  role="option"
                  aria-selected={artist.id === selected?.id}
                  className={catalogFilterOptionClass}
                  onClick={() => select(artist)}
                >
                  {artist.name}
                </button>
              ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
