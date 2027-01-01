import { useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Button } from '@/shared/ui/button'
import type { CatalogSort } from '../api/catalog-api'

const sortLabels: Record<CatalogSort, string> = {
  LATEST: '최신순',
  OLDEST: '오래된순',
  VIEWS: '인기순',
}
export function CatalogSortMenu({
  sort,
  onChange,
}: {
  sort: CatalogSort
  onChange: (sort: CatalogSort) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button
          className="h-[34px] min-h-0 cursor-pointer gap-1.5 rounded-lg border border-[#e7eaf3] bg-[#f8f9fd] px-2 py-0 text-[13px] font-normal text-[#68748f] lg:h-[35px] lg:gap-2 lg:px-3 lg:text-sm [[data-theme=dark]_&]:border-[#373c4e] [[data-theme=dark]_&]:bg-[#202331] [[data-theme=dark]_&]:text-[#a3a9c1]"
          aria-label={`정렬 선택: ${sortLabels[sort]}`}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 4h16l-6.5 7.5V19l-3-1.5v-6L4 4Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
          {sortLabels[sort]}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="z-50 w-36 rounded-xl border border-line bg-white p-[7px] text-ink [[data-theme=dark]_&]:bg-[#1b1e2b]"
        >
          <div
            role="menu"
            aria-label="곡 정렬"
            className="grid gap-[3px]"
            onKeyDown={(event) => {
              const buttons = Array.from(
                event.currentTarget.querySelectorAll<HTMLButtonElement>(
                  'button',
                ),
              )
              const index = buttons.indexOf(
                document.activeElement as HTMLButtonElement,
              )
              const target =
                event.key === 'ArrowDown'
                  ? (index + 1) % buttons.length
                  : event.key === 'ArrowUp'
                    ? (index + buttons.length - 1) % buttons.length
                    : event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? buttons.length - 1
                        : null
              if (target !== null) {
                event.preventDefault()
                buttons[target]?.focus()
              }
            }}
          >
            {(Object.entries(sortLabels) as [CatalogSort, string][]).map(
              ([value, label]) => (
                <Button
                  key={value}
                  role="menuitemradio"
                  aria-checked={sort === value}
                  className={`h-[38px] min-h-0 cursor-pointer justify-start rounded-lg bg-transparent px-3 py-0 font-normal hover:bg-tint ${sort === value ? 'bg-tint font-bold text-brand' : ''}`}
                  onClick={() => {
                    onChange(value)
                    setOpen(false)
                  }}
                >
                  {label}
                </Button>
              ),
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
