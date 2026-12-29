import {
  catalogFilterOptionClass,
  catalogFilterPopoverClass,
} from './catalog-filter-styles'
import * as Popover from '@radix-ui/react-popover'
import { useState } from 'react'
import { useMemberDirectory } from '@/entities/member'
import { Button } from '@/shared/ui/button'

export function CatalogMemberFilter({
  memberId,
  onChange,
}: {
  memberId: string
  onChange: (memberId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const members = useMemberDirectory(open || !!memberId)
  const selected = members?.find(({ id }) => id === memberId)
  const normalize = (value: string) =>
    value.normalize('NFKC').toLowerCase().replace(/\s+/g, '')
  const choices = [{ id: '', name: '전체 멤버' }, ...(members ?? [])].filter(
    ({ name }) => normalize(name).includes(normalize(search)),
  )

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setSearch('')
      }}
    >
      <Popover.Trigger asChild>
        <Button className="h-[34px] min-h-0 cursor-pointer gap-2 rounded-lg border border-[#e7eaf3] bg-[#f8f9fd] px-3 py-0 text-[13px] font-normal text-[#68748f] lg:h-[35px] lg:text-sm [[data-theme=dark]_&]:border-[#373c4e] [[data-theme=dark]_&]:bg-[#202331] [[data-theme=dark]_&]:text-[#a3a9c1]">
          {selected?.name ?? '전체 멤버'}
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
            className={open ? 'rotate-180' : ''}
          >
            <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className={catalogFilterPopoverClass}
        >
          <label className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3">
            <svg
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
              aria-label="멤버 이름 검색"
              placeholder="멤버 이름 검색"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted"
            />
          </label>
          <div className="mt-1 max-h-56 overflow-auto">
            {choices.map(({ id, name }) => (
              <button
                key={id}
                type="button"
                aria-pressed={memberId === id}
                onClick={() => {
                  onChange(id)
                  setOpen(false)
                  setSearch('')
                }}
                className={catalogFilterOptionClass}
              >
                {name}
              </button>
            ))}
            {!choices.length && (
              <p className="px-3 py-2">일치하는 멤버가 없습니다</p>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
