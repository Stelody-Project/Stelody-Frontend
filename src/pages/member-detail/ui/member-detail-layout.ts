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
export const memberSongTypes = [
  ['ALL', '전체'],
  ['ORIGINAL', '오리지널'],
  ['COVER', '커버'],
  ['3D', '3D 라이브'],
] as const
