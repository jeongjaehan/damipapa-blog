export interface InspirationInput {
  url: string
  title: string
  source: string
  image: string | null
  line: string
  note: string
  tags: string | null // JSON array
}

// 페이지와 모든 컴포넌트가 읽는 단일 뷰 타입. DB 행은 page.tsx에서 한 번만 변환한다.
export interface InspirationView {
  id: number
  url: string
  title: string
  source: string
  image: string | null
  line: string
  note: string
  tags: string[]
  createdAt: string
  kind: '영상' | '글'
  thumb: string | null
}

export interface InspirationSummary {
  total: number
  tags: [string, number][]
  sources: [string, number][]
  video: number
  text: number
}

type ParseResult = { ok: true; data: InspirationInput } | { ok: false; message: string }

const fail = (message: string): ParseResult => ({ ok: false, message })

function httpUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2048) return null
  try {
    const u = new URL(value.trim())
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

// 입력 검증은 여기서만 한다. url, image는 href/src로 쓰이므로 http(s)만 허용.
export function parseInspirationInput(body: unknown): ParseResult {
  if (typeof body !== 'object' || body === null) return fail('잘못된 요청입니다')
  const b = body as Record<string, unknown>

  const url = httpUrl(b.url)
  if (!url) return fail('http 또는 https URL만 사용할 수 있습니다')

  const title = str(b.title)
  if (title.length < 1 || title.length > 200) return fail('제목은 1~200자여야 합니다')

  const line = str(b.line)
  if (line.length < 1 || line.length > 300) return fail('가져간 한 줄은 1~300자여야 합니다')

  if (b.note != null && typeof b.note !== 'string') return fail('소감이 올바르지 않습니다')
  const note = str(b.note)
  if (note.length > 5000) return fail('소감은 5000자 이하여야 합니다')

  if (b.source != null && typeof b.source !== 'string') return fail('출처가 올바르지 않습니다')
  const source = str(b.source) || sourceLabel(url)
  if (source.length > 200) return fail('출처는 200자 이하여야 합니다')

  let image: string | null = null
  if (b.image != null && str(b.image) !== '') {
    image = httpUrl(b.image)
    if (!image) return fail('이미지 주소는 http 또는 https URL이어야 합니다')
  }

  let tags: string[] = []
  if (b.tags != null) {
    if (!Array.isArray(b.tags) || b.tags.some((t) => typeof t !== 'string')) return fail('주제가 올바르지 않습니다')
    tags = [...new Set((b.tags as string[]).map((t) => t.trim()).filter(Boolean))]
    if (tags.some((t) => t.length > 30)) return fail('주제는 30자 이하여야 합니다')
    if (tags.length > 5) return fail('주제는 5개까지 고를 수 있습니다')
  }

  return {
    ok: true,
    data: { url, title, source, image, line, note, tags: tags.length ? JSON.stringify(tags) : null },
  }
}

export function youtubeId(url: string): string | null {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return null
  }
  const host = u.hostname.replace(/^(www|m)\./, '')
  let id: string | null = null
  if (host === 'youtu.be') id = u.pathname.split('/')[1] ?? null
  else if (host === 'youtube.com') {
    const [, kind, rest] = u.pathname.split('/')
    if (kind === 'watch') id = u.searchParams.get('v')
    else if (kind === 'shorts' || kind === 'embed') id = rest ?? null
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null
}

export function sourceLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function parseTags(raw: string | null): string[] {
  if (!raw) return []
  try {
    const v = JSON.parse(raw)
    return Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : []
  } catch {
    return []
  }
}

const ranked = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1])
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1)

const DAY = 86_400_000

export function summarize(
  items: Pick<InspirationView, 'tags' | 'source' | 'kind' | 'createdAt'>[],
  now: Date
): InspirationSummary {
  const tags = new Map<string, number>()
  const sources = new Map<string, number>()
  let video = 0
  let text = 0
  let total = 0
  for (const it of items) {
    if (now.getTime() - new Date(it.createdAt).getTime() > 90 * DAY) continue
    total++
    it.tags.forEach((t) => bump(tags, t))
    if (it.source) bump(sources, it.source)
    if (it.kind === '영상') video++
    else text++
  }
  return { total, tags: ranked(tags), sources: ranked(sources), video, text }
}
