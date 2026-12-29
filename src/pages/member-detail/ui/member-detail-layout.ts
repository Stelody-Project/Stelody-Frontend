export const memberDetailGrid =
  'grid min-w-0 items-start gap-7 lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-8'
export const memberProfileCard =
  'flex min-w-0 flex-col items-center gap-3.5 rounded-[20px] border border-[#e6e8f0] bg-bg [[data-theme=dark]_&]:border-[#393c4f] [[data-theme=dark]_&]:bg-[#1d1f2c] px-5 py-[22px] text-center lg:items-start lg:gap-[18px] lg:pt-5 lg:text-left'
export const memberProfileArtwork =
  'size-28 rounded-full lg:aspect-square lg:h-auto lg:w-full lg:rounded-2xl'
export const memberProfileCounts =
  'grid w-full grid-cols-3 gap-1 border-t border-line pt-3 text-center'
export const memberSongsPanel = 'min-w-0 space-y-3.5 lg:space-y-4'
export const memberSongTypeRow = 'flex flex-wrap gap-1.5 lg:gap-2'
export const memberSongTypeButton =
  'min-h-9 rounded-lg px-2.5 py-2 text-[13px] font-medium lg:min-h-11 lg:px-[18px]'
export const memberCoverButton = 'min-h-9 rounded-lg px-3 py-2 text-xs'
export const memberSongTable = 'overflow-hidden rounded-xl border border-line'
export const memberSongRow =
  'grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 px-2.5 lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_100px] lg:gap-5 lg:px-4'
export const memberSongTableHeader =
  'hidden bg-[#f8f9fd] [[data-theme=dark]_&]:bg-[#202331] py-3 text-[13px] text-muted lg:grid'
export const memberSongTitleCell = 'flex min-w-0 items-center gap-2.5 lg:gap-5'
export const memberSongThumbnail =
  'aspect-video w-[94px] rounded-md lg:w-[104px]'

export const memberSongPageSize = 10
export const memberSongTypes = [
  ['ALL', '전체'],
  ['ORIGINAL', '오리지널'],
  ['COVER', '커버'],
  ['3D', '3D 라이브'],
] as const
