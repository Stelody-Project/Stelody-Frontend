import { rewrite } from '@vercel/functions'
import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import middleware, { identityHeadersFor } from '../../../middleware'

vi.mock('@vercel/functions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@vercel/functions')>()
  return { ...actual, rewrite: vi.fn(actual.rewrite) }
})

const backend = 'https://backend.example.test'
beforeEach(() => vi.stubEnv('BACKEND_ORIGIN', backend))

const key = Buffer.alloc(32, 7).toString('base64')
const request = (ip = '203.0.113.7') =>
  new Request('https://stelody.fans/api/v1/songs?size=20', {
    headers: {
      'x-vercel-forwarded-for': ip,
      'x-forwarded-for': '192.0.2.1',
      'x-stelody-client-ip': '192.0.2.2',
      'x-stelody-client-signature': 'forged',
    },
  })

describe('trusted proxy identity', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    vi.mocked(rewrite).mockClear()
  })
  it('returns the ordinary problem contract without a configured runtime key', async () => {
    vi.stubEnv('PROXY_IDENTITY_SECRET', '')
    const response = await middleware(request())
    expect(response.status).toBe(503)
    expect(response.headers.get('content-type')).toBe(
      'application/problem+json',
    )
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('retry-after')).toBe('60')
    const body = await response.json()
    expect(body).toMatchObject({
      code: 'PROXY_IDENTITY_UNAVAILABLE',
      fieldErrors: [],
    })
    expect(JSON.stringify(body)).not.toContain('forged')
  })
  it('overwrites attacker identity headers and signs only the platform IP', async () => {
    const headers = await identityHeadersFor(request(), key, 1796169600)
    expect(headers.get('x-stelody-client-ip')).toBe('203.0.113.7')
    expect(headers.get('x-stelody-client-signature')).toBe(
      createHmac('sha256', Buffer.from(key, 'base64'))
        .update('v1\n1796169600\n203.0.113.7\nGET\n/api/v1/songs')
        .digest('hex'),
    )
  })
  it.each(['evil.test', '127.0.0.1, 192.0.2.1', '999.0.0.1', 'fe80::1%lo0'])(
    'rejects invalid platform IP %s',
    async (ip) => {
      await expect(identityHeadersFor(request(ip), key)).rejects.toThrow()
    },
  )
  it('fails closed without a valid key', async () => {
    await expect(identityHeadersFor(request(), '')).rejects.toThrow()
  })
  it('fails closed without a backend origin even for requests without a signature', async () => {
    vi.stubEnv('BACKEND_ORIGIN', '')
    const response = await middleware(
      new Request('https://stelody.fans/api/v1/auth/callback/google'),
    )
    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({
      stageCode: 'PROXY_IDENTITY_ORIGIN_CONFIG',
    })
    expect(rewrite).not.toHaveBeenCalled()
  })
  it('does not require a signing key for OAuth callbacks', async () => {
    const response = await middleware(
      new Request('https://stelody.fans/api/v1/auth/callback/google'),
    )
    expect(response.headers.get('x-middleware-rewrite')).toBe(
      `${backend}/api/v1/auth/callback/google`,
    )
  })
})

describe('runtime failure stages', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it.each([
    ['', '203.0.113.7', 'ENV_MISSING'],
    ['%', '203.0.113.7', 'KEY_BASE64'],
    [Buffer.alloc(31).toString('base64'), '203.0.113.7', 'KEY_LENGTH'],
    [key, '', 'PLATFORM_IP_MISSING'],
    [key, 'invalid', 'PLATFORM_IP_INVALID'],
  ])(
    'fails closed with only a fixed diagnosis code',
    async (secret, ip, stage) => {
      vi.stubEnv('PROXY_IDENTITY_SECRET', secret)
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})
      const response = await middleware(request(ip))
      expect(response.status).toBe(503)
      expect(await response.json()).toMatchObject({
        code: 'PROXY_IDENTITY_UNAVAILABLE',
        stageCode: `PROXY_IDENTITY_${stage}`,
      })
      expect(log.mock.calls).toEqual([[`PROXY_IDENTITY_${stage}`]])
    },
  )

  it.each(['importKey', 'sign'] as const)(
    'discards %s exception contents',
    async (method) => {
      vi.stubEnv('PROXY_IDENTITY_SECRET', key)
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})
      vi.spyOn(crypto.subtle, method).mockRejectedValueOnce(
        new Error(`secret ${key} 203.0.113.7`),
      )
      const response = await middleware(request())
      const body = await response.text()
      const stage = method === 'importKey' ? 'HMAC_IMPORT' : 'HMAC_SIGN'
      expect(body).toContain(`PROXY_IDENTITY_${stage}`)
      expect(body).not.toContain(key)
      expect(body).not.toContain('203.0.113.7')
      expect(log.mock.calls).toEqual([[`PROXY_IDENTITY_${stage}`]])
    },
  )

  it('reports rewrite failures without exposing the signed headers', async () => {
    vi.stubEnv('PROXY_IDENTITY_SECRET', key)
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(rewrite).mockImplementationOnce(() => {
      throw new Error('sensitive request')
    })
    const response = await middleware(request())
    expect(await response.json()).toMatchObject({
      stageCode: 'PROXY_IDENTITY_REWRITE',
    })
    expect(log.mock.calls).toEqual([['PROXY_IDENTITY_REWRITE']])
  })

  it.each(['203.0.113.7', '2001:db8::1'])(
    'passes valid IPv4/IPv6 identity through rewrite',
    async (ip) => {
      vi.stubEnv('PROXY_IDENTITY_SECRET', key)
      const response = await middleware(request(ip))
      expect(response.headers.get('x-middleware-rewrite')).toBe(
        `${backend}/api/v1/songs?size=20`,
      )
      expect(
        response.headers.get('x-middleware-request-x-stelody-client-ip'),
      ).toBe(ip)
      expect(
        response.headers.get('x-middleware-request-x-stelody-client-signature'),
      ).toMatch(/^[a-f0-9]{64}$/)
    },
  )
})
