import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'
import { sourceLabel, youtubeId } from './inspiration'

export interface Preview {
  title: string
  source: string
  image: string | null
}

const blocked = new BlockList()
for (const [net, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16], // EC2 메타데이터 주소 포함
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 3],
] as const) {
  blocked.addSubnet(net, prefix, 'ipv4')
}
for (const [net, prefix] of [
  ['::', 96], // ::, ::1, IPv4-호환 주소(::a.b.c.d)
  ['64:ff9b::', 96], // NAT64: 내부 IPv4를 감쌀 수 있음
  ['2002::', 16], // 6to4: 내부 IPv4를 감쌀 수 있음
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const) {
  blocked.addSubnet(net, prefix, 'ipv6')
}

export function isPublicAddress(ip: string): boolean {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)
  if (mapped) return isPublicAddress(mapped[1])
  const family = isIP(ip)
  if (family === 0) return false
  return !blocked.check(ip, family === 4 ? 'ipv4' : 'ipv6')
}

const MAX_REDIRECTS = 3
const MAX_BYTES = 512 * 1024

async function assertSafe(raw: string): Promise<URL> {
  const u = new URL(raw)
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('protocol')
  if (u.username || u.password) throw new Error('credentials')
  if (u.port && u.port !== (u.protocol === 'https:' ? '443' : '80')) throw new Error('port')
  const host = u.hostname.replace(/^\[|\]$/g, '')
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true })
  if (addrs.length === 0 || addrs.some((a) => !isPublicAddress(a.address))) throw new Error('address')
  return u
}

// ponytail: DNS 검사와 실제 연결이 따로 resolve 되어 DNS rebinding 틈이 남는다.
// 관리자 전용 엔드포인트라 감수한다. 올리려면 검사한 IP로 연결을 고정(pin)할 것.
async function guardedFetch(raw: string): Promise<{ res: Response; url: URL }> {
  let current = raw
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const url = await assertSafe(current)
    const res = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
      headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0 (compatible; damipapa-blog-preview)' },
    })
    const loc = res.headers.get('location')
    if (res.status >= 300 && res.status < 400 && loc) {
      await res.body?.cancel()
      current = new URL(loc, url).href
      continue
    }
    return { res, url }
  }
  throw new Error('redirects')
}

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader()
  if (!reader) return ''
  const chunks: Uint8Array[] = []
  let size = 0
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    size += value.length
  }
  await reader.cancel()
  return Buffer.concat(chunks).subarray(0, MAX_BYTES).toString('utf8')
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
function decode(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, n) => ENTITIES[n])
    .trim()
}

function metaContent(html: string, key: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attr = (name: string) =>
      new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag)
    const k = attr('property') ?? attr('name')
    if ((k?.[1] ?? k?.[2])?.toLowerCase() !== key) continue
    const c = attr('content')
    const v = c?.[1] ?? c?.[2]
    if (v) return decode(v)
  }
  return null
}

export async function fetchPreview(rawUrl: string): Promise<Preview | null> {
  try {
    const yt = youtubeId(rawUrl)
    if (yt) {
      const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(rawUrl)}`, {
        signal: AbortSignal.timeout(5000),
      })
      if (!res.ok) return null
      const j = (await res.json()) as { title?: string; author_name?: string }
      if (!j.title) return null
      return { title: j.title, source: j.author_name ?? 'youtube.com', image: null }
    }

    const { res, url } = await guardedFetch(rawUrl)
    if (!res.ok || !(res.headers.get('content-type') ?? '').toLowerCase().includes('text/html')) return null
    const html = await readCapped(res)

    const htmlTitle = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]
    const title = metaContent(html, 'og:title') ?? (htmlTitle ? decode(htmlTitle) : null)
    if (!title) return null

    let image: string | null = null
    const og = metaContent(html, 'og:image')
    if (og) {
      try {
        const u = new URL(og, url)
        if (u.protocol === 'http:' || u.protocol === 'https:') image = u.href
      } catch {}
    }
    return { title, source: metaContent(html, 'og:site_name') ?? sourceLabel(url.href), image }
  } catch {
    return null
  }
}
