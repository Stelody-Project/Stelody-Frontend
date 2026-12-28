import { test, expect } from '../../support/fixtures'
import { detail } from '../../support/song-detail-fixtures'

const standard = {
  ...detail.representativeVideo,
  videoVersion: 'STANDARD' as const,
  publishedAt: detail.song.publishedAt,
  viewCount: detail.song.viewCount,
  viewsObservedAt: null,
}
const live = {
  ...standard,
  id: '00000000-0000-4000-8000-000000000399',
  youtubeId: 'liveVideo12',
  url: 'https://www.youtube.com/watch?v=liveVideo12',
  videoVersion: '3D' as const,
  publishedAt: '2026-12-21T00:00:00Z',
  viewCount: null,
  viewsObservedAt: '2026-12-22T00:00:00Z',
}
const song = {
  ...detail.song,
  type: 'ORIGINAL' as const,
  youtubeId: standard.youtubeId,
}
const response = {
  ...detail,
  song,
  representativeVideo: standard,
  videos: [standard, live],
  relatedSongs: [],
  searchHelp: { ...detail.searchHelp, visibility: 'NORMAL' as const },
}

test.beforeEach(async ({ page }) => {
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ body: '<html></html>', contentType: 'text/html' }),
  )
  await page.route('https://i.ytimg.com/**', (route) => route.abort())
  await page.route('**/api/v1/songs/by-youtube/*', (route) => {
    const id = new URL(route.request().url()).pathname.split('/').at(-1)
    return route.fulfill({
      json: {
        ...response,
        selectedVideo: id === live.youtubeId ? live : standard,
      },
    })
  })
})

test('일반 영상에서 3D 라이브로 이동하고 원래 영상으로 돌아온다', async ({
  page,
}) => {
  await page.goto(`/songs/${standard.youtubeId}`)
  const link = page.getByRole('link', {
    name: `${song.title} 3D 라이브 상세 보기`,
    exact: true,
  })
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', `/songs/${live.youtubeId}`)
  await expect(link).toContainText('3D 라이브')
  const thumbnail = link.locator('span[aria-hidden="true"]')
  await expect(thumbnail).toHaveCSS(
    'width',
    test.info().project.name === 'mobile' ? '104px' : '160px',
  )
  await link.click()
  await expect(page).toHaveURL(`/songs/${live.youtubeId}`)
  const heading = page.locator('header').filter({
    has: page.getByRole('heading', {
      level: 1,
      name: song.title,
      exact: true,
    }),
  })
  await expect(heading.getByText('3D 라이브', { exact: true })).toBeVisible()
  await expect(
    page.locator(`iframe[title="${song.title} YouTube 영상"]`),
  ).toHaveAttribute(
    'src',
    `https://www.youtube-nocookie.com/embed/${live.youtubeId}`,
  )
  const original = page.getByRole('link', {
    name: `${song.title} 오리지널 영상 상세 보기`,
    exact: true,
  })
  await expect(original).toHaveAttribute('href', `/songs/${standard.youtubeId}`)
  await original.click()
  await expect(page).toHaveURL(`/songs/${standard.youtubeId}`)
  await expect(
    page.locator(`iframe[title="${song.title} YouTube 영상"]`),
  ).toHaveAttribute(
    'src',
    `https://www.youtube-nocookie.com/embed/${standard.youtubeId}`,
  )
  await page.goBack()
  await expect(page).toHaveURL(`/songs/${live.youtubeId}`)
  await expect(heading.getByText('3D 라이브', { exact: true })).toBeVisible()
})

test('직접 접속과 새로고침·다크 모드에서도 선택한 3D 영상을 유지한다', async ({
  page,
}) => {
  await page.goto(`/songs/${live.youtubeId}`)
  await page.reload()
  await expect(
    page.locator(`iframe[title="${song.title} YouTube 영상"]`),
  ).toHaveAttribute(
    'src',
    `https://www.youtube-nocookie.com/embed/${live.youtubeId}`,
  )
  await page.getByRole('button', { name: '메뉴 열기' }).click()
  await page
    .getByRole('button', { name: '다크 모드로 변경', exact: true })
    .click()
  await page.keyboard.press('Escape')
  await expect(
    page.getByRole('link', {
      name: `${song.title} 오리지널 영상 상세 보기`,
      exact: true,
    }),
  ).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
})

test('대체 영상이 없거나 잘못된 영상 주소인 경우 이동 카드를 표시하지 않는다', async ({
  page,
}) => {
  await page.route('**/api/v1/songs/by-youtube/*', (route) =>
    route.fulfill({
      json: {
        ...response,
        selectedVideo: standard,
        videos: [standard, { ...live, youtubeId: 'invalid/video' }],
      },
    }),
  )
  await page.goto(`/songs/${standard.youtubeId}`)
  await expect(
    page.getByRole('heading', { level: 1, name: song.title, exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('region', { name: '3D 라이브', exact: true }),
  ).toHaveCount(0)
  await expect(
    page.getByRole('link', { name: `${song.title} 3D 라이브 상세 보기` }),
  ).toHaveCount(0)
})

test('재생 불가 영상 요청은 API가 선택한 대표 영상으로 표시한다', async ({
  page,
}) => {
  await page.route('**/api/v1/songs/by-youtube/*', (route) =>
    route.fulfill({
      json: {
        ...response,
        videos: [standard, { ...live, embeddable: false }],
        selectedVideo: standard,
      },
    }),
  )
  await page.goto(`/songs/${live.youtubeId}`)
  await expect(page.locator('iframe')).toHaveAttribute(
    'src',
    `https://www.youtube-nocookie.com/embed/${standard.youtubeId}`,
  )
  await expect(page.getByText('현재 조회수 124,800회')).toBeVisible()
})

test('선택 영상의 정보와 달성 기록 커서를 사용하고 전환 시 초기화한다', async ({
  page,
}) => {
  const requests: (string | null)[][] = []
  await page.route(`**/api/v1/songs/${song.id}/milestones?*`, (route) => {
    const params = new URL(route.request().url()).searchParams
    const video = params.get('youtubeId') === live.youtubeId ? live : standard
    const cursor = params.get('cursor')
    requests.push([params.get('youtubeId'), cursor, params.get('size')])
    return route.fulfill({
      json: {
        songId: song.id,
        youtubeId: video.youtubeId,
        videoId: video.id,
        items: cursor
          ? [{ target: 100000, detectedAt: '2026-12-21T00:00:00Z' }]
          : [],
        hasNext: !cursor,
        nextCursor: cursor ? null : 'next+/=',
      },
    })
  })
  await page.goto(`/songs/${live.youtubeId}`)
  await expect(
    page.locator(`time[datetime="${live.publishedAt}"]`),
  ).toBeVisible()
  await expect(page.getByText('현재 조회수 미수집')).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveCount(0)
  await page.getByRole('button', { name: '달성 기록 펼치기' }).click()
  await page.getByRole('button', { name: '더 보기', exact: true }).click()
  await expect(page.getByText('10만 회 달성')).toBeVisible()
  await page.getByRole('link', { name: /오리지널 영상 상세 보기/ }).click()
  await page.getByRole('button', { name: '달성 기록 펼치기' }).click()
  await expect(
    page.getByRole('button', { name: '더 보기', exact: true }),
  ).toBeVisible()
  expect(requests).toEqual([
    [live.youtubeId, null, '20'],
    [live.youtubeId, 'next+/=', '20'],
    [standard.youtubeId, null, '20'],
  ])
  await page.getByRole('link', { name: /3D 라이브 상세 보기/ }).click()
  await page.getByRole('button', { name: '달성 기록 펼치기' }).click()
  await expect(
    page.getByRole('button', { name: '더 보기', exact: true }),
  ).toBeVisible()
  await expect(page.getByText('10만 회 달성')).toHaveCount(0)
})
