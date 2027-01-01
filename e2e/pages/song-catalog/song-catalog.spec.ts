import { test, expect, makeSong, emptyPage } from '../../support/fixtures'

test('전체곡은 세로 목록과 통합 검색 헤더를 표시한다', async ({ page }) => {
  const songs = [makeSong(1), makeSong(2, { type: 'ORIGINAL' }), makeSong(3)]
  await page.route('**/api/v1/songs?*', (route) =>
    route.fulfill({ json: { ...emptyPage, items: songs, totalCount: 3 } }),
  )
  await page.goto('/songs')
  await expect(
    page.getByRole('heading', { name: '전체 곡', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(3)
  await expect(page.getByRole('article').nth(0)).toContainText('COVER')
  await expect(page.getByRole('article').nth(1)).toContainText('ORIGINAL')
  await expect(
    page.getByRole('region', { name: '전체곡 목록', exact: true }),
  ).toHaveCSS('transform', 'none')
  const first = await page.getByRole('article').nth(0).boundingBox()
  const second = await page.getByRole('article').nth(1).boundingBox()
  const third = await page.getByRole('article').nth(2).boundingBox()
  expect(second!.y).toBeGreaterThan(first!.y)
  expect(third!.y).toBeGreaterThan(second!.y)
  expect(first!.width).toBe(second!.width)
  await expect(
    page.getByRole('article').first().getByRole('link'),
  ).toHaveAttribute('href', `/songs/${songs[0]!.id}`)
  await page.getByRole('searchbox').fill('곡 검색')
  await page.getByRole('searchbox').press('Enter')
  await expect(page).toHaveURL(/\/search\?q=/)
  await expect(page.getByRole('searchbox')).toHaveValue('곡 검색')
  await page.goBack()
  await expect(
    page.getByRole('heading', { name: '전체 곡', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('searchbox')).toHaveValue('')
})

test('전체곡의 긴 제목과 멤버명은 행 안에서 잘리고 가로 스크롤이 생기지 않는다', async ({
  page,
}) => {
  const title = '아주 긴 노래 제목 '.repeat(12)
  const name = '아주 긴 참여 멤버 이름 '.repeat(10)
  await page.route('**/api/v1/songs?*', (route) =>
    route.fulfill({
      json: {
        ...emptyPage,
        items: [
          makeSong(1, {
            title,
            participants: [{ ...makeSong(1).participants[0]!, name }],
          }),
        ],
        totalCount: 1,
      },
    }),
  )
  await page.goto('/songs')
  await expect(page.getByRole('article')).toHaveCount(1)
  const card = page.getByRole('article')
  await expect
    .poll(() =>
      card.evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter(
              (a) =>
                a.playState === 'running' &&
                a.effect?.getTiming().iterations === Infinity,
            ).length,
      ),
    )
    .toBe(0)
  await page.getByRole('button', { name: '메뉴 열기' }).click()
  await page.getByRole('button', { name: '다크 모드로 변경' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect
    .poll(() =>
      card.evaluate((el) => el.getAnimations({ subtree: true }).length),
    )
    .toBe(0)
})

test('정렬 변경과 뒤로 가기에서 주소를 유지한다', async ({ page }) => {
  await page.route('**/api/v1/songs?*', (route) => {
    const sort = new URL(route.request().url()).searchParams.get('sort')
    const id = sort === 'VIEWS' ? 3 : sort === 'OLDEST' ? 2 : 1
    return route.fulfill({
      json: { ...emptyPage, items: [makeSong(id)], totalCount: 1 },
    })
  })
  await page.goto('/songs')
  const rows = page.getByRole('article')
  await expect(rows).toContainText('테스트 노래 1')
  await page.getByRole('button', { name: '정렬 선택: 최신순' }).click()
  await page.getByRole('menuitemradio', { name: '오래된순' }).click()
  await expect(rows).toContainText('테스트 노래 2')
  await page.getByRole('button', { name: '정렬 선택: 오래된순' }).click()
  await page.getByRole('menuitemradio', { name: '인기순' }).click()
  await expect(rows).toContainText('테스트 노래 3')
  await expect(page).toHaveURL(/\/songs$/)
  await page.goBack()
  await expect(rows).toContainText('테스트 노래 2')
  await page.reload()
  await expect(rows).toContainText('테스트 노래 2')
})

for (const restoreWithError of [false, true]) {
  test(`새로고침 후 마지막 페이지를 복원한다 (${restoreWithError ? '조회 실패 후 재시도' : '정상 조회'})`, async ({
    page,
  }) => {
    let fail = false
    const cursors: (string | null)[] = []
    await page.route('**/api/v1/songs?*', (route) => {
      const cursor = new URL(route.request().url()).searchParams.get('cursor')
      cursors.push(cursor)
      if (cursor && fail)
        return route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } })
      return route.fulfill({
        json: {
          items: Array.from({ length: cursor ? 3 : 20 }, (_, index) =>
            makeSong(index + (cursor ? 21 : 1)),
          ),
          totalCount: 23,
          hasNext: !cursor,
          nextCursor: cursor ? null : 'opaque+/=',
        },
      })
    })
    await page.goto('/songs')
    const rows = page.getByRole('article')
    await expect(rows).toHaveCount(10)
    await page.getByRole('button', { name: '3 페이지', exact: true }).click()
    await expect(rows).toHaveCount(3)
    await expect(rows.first()).toContainText('테스트 노래 21')
    const previousRequests = cursors.length
    fail = restoreWithError
    await page.reload()
    if (restoreWithError) {
      await expect(
        page.getByText('노래를 더 불러오지 못했습니다'),
      ).toBeVisible()
      fail = false
      await page.getByRole('button', { name: '다시 시도' }).click()
    }
    await expect(rows).toHaveCount(3)
    await expect(rows.first()).toContainText('테스트 노래 21')
    await expect(
      page.getByRole('button', { name: '3 페이지', exact: true }),
    ).toHaveAttribute('aria-current', 'page')
    await expect(
      page.getByRole('button', { name: '다음 페이지' }),
    ).toBeDisabled()
    expect(cursors.slice(previousRequests, previousRequests + 2)).toEqual([
      null,
      'opaque+/=',
    ])
  })
}

test('Figma 전체곡 화면에서 유형과 멤버가 같은 목록에 적용된다', async ({
  page,
}) => {
  const member = { id: makeSong(1).participants[0]!.id, name: '테스트 멤버' }
  await page.route('**/api/v1/members?*', (route) =>
    route.fulfill({ json: { ...emptyPage, items: [member], totalCount: 1 } }),
  )
  const originalArtist = {
    id: '00000000-0000-4000-8000-000000000078',
    name: 'Vaundy',
  }
  await page.route('**/api/v1/songs/original-artists?*', (route) =>
    route.fulfill({ json: [originalArtist] }),
  )
  await page.route('**/api/v1/songs?*', (route) => {
    const params = new URL(route.request().url()).searchParams
    const type = params.get('type') === 'ORIGINAL' ? 'ORIGINAL' : 'COVER'
    const version = params.get('videoVersion')
    const count =
      params.has('memberIds') ||
      params.has('originalArtistId') ||
      version === '3D'
        ? 1
        : 12
    return route.fulfill({
      json: {
        ...emptyPage,
        items: Array.from({ length: count }, (_, index) =>
          makeSong(
            version === 'ALL' && index === 11 ? 1 : index + 1,
            version === '3D' || (version === 'ALL' && index === 11)
              ? { type, videoVersion: '3D', youtubeId: 'altVideo_01' }
              : {
                  type,
                  videoVersion: 'STANDARD',
                  youtubeId: `testvid${String(index).padStart(4, '0')}`,
                },
          ),
        ),
        totalCount: count,
      },
    })
  })
  await page.goto('/songs')
  const list = page.getByRole('region', { name: '전체곡 목록' })
  const rows = list.getByRole('article')
  await expect(page.getByRole('heading', { name: '전체 곡' })).toBeVisible()
  await expect(page.getByText('총 12곡')).toBeVisible()
  await expect(rows).toHaveCount(10)
  const desktop = page.viewportSize()!.width >= 1024
  const firstRow = (await rows.first().boundingBox())!
  expect(firstRow.height).toBeCloseTo(desktop ? 78.5 : 72.875, 1)
  if (desktop) {
    const badge = (await rows
      .first()
      .getByText('COVER', { exact: true })
      .boundingBox())!
    expect(badge.x).toBeGreaterThan(firstRow.x + firstRow.width * 0.85)
    expect(badge.y).toBeLessThan(firstRow.y + firstRow.height / 2)
  }

  expect((await rows.nth(1).boundingBox())!.y).toBeGreaterThan(
    (await rows.first().boundingBox())!.y,
  )
  await page.getByRole('button', { name: '다음 페이지' }).click()
  await expect(rows).toHaveCount(2)
  await expect(rows.first()).toContainText('테스트 노래 11')
  await expect(rows.last()).toContainText('3D LIVE')
  await expect(rows.last().getByRole('link')).toHaveAttribute(
    'href',
    '/songs/altVideo_01',
  )
  await page.getByRole('button', { name: '3D 라이브' }).click()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('3D LIVE')

  await page.getByRole('button', { name: '오리지널', exact: true }).click()
  await expect(rows).toHaveCount(10)
  await expect(rows.first()).toContainText('ORIGINAL')
  await page.getByRole('button', { name: '커버', exact: true }).click()
  await expect(rows.first()).toContainText('COVER')
  const artist = page.getByRole('combobox', {
    name: '원곡 가수 검색',
    exact: true,
  })
  await artist.fill('Vau')
  const option = page.getByRole('option', { name: originalArtist.name })
  await expect(option).toBeVisible()
  await expect(rows).toHaveCount(10)
  const artistRequest = page.waitForRequest((candidate) => {
    const params = new URL(candidate.url()).searchParams
    return (
      params.get('originalArtistId') === originalArtist.id &&
      params.get('type') === 'COVER' &&
      params.get('videoVersion') === 'STANDARD'
    )
  })
  await option.click()
  await artistRequest
  await expect(rows).toHaveCount(1)
  await expect(artist).toHaveValue('Vaundy')
  await expect(artist).toHaveClass(/text-brand/)
  await artist.fill('다시 검색')
  await expect(artist).not.toHaveClass(/text-brand/)
  await expect(rows).toHaveCount(1)
  await expect(page).toHaveURL(/\/songs$/)
  await page.getByRole('button', { name: '원곡 가수 검색어 지우기' }).click()
  await expect(rows).toHaveCount(10)

  await page.getByRole('button', { name: '전체 멤버' }).click()
  await page.getByRole('textbox', { name: '멤버 이름 검색' }).fill('테스트')
  const request = page.waitForRequest((candidate) => {
    const url = new URL(candidate.url())
    return (
      url.pathname === '/api/v1/songs' &&
      url.searchParams.get('type') === 'COVER' &&
      url.searchParams.get('memberIds') === member.id
    )
  })
  await page.getByRole('button', { name: member.name, exact: true }).click()
  await request
  await expect(rows).toHaveCount(1)
  await expect(page.getByText('총 1곡')).toBeVisible()
  await expect(page).toHaveURL(/\/songs$/)
  await page.goBack()
  await expect(rows).toHaveCount(10)
  await expect(
    page.getByRole('button', { name: '커버', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/\/songs$/)
})
