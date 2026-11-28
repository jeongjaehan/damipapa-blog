import { Metadata } from 'next'
import { prisma } from '@/lib/db'
import InspirationBoard from '@/components/inspirations/InspirationBoard'
import { InspirationView, parseTags, summarize, youtubeId } from '@/lib/inspiration'

export const dynamic = 'force-dynamic'

const description = '요즘 보고 읽은 것 가운데 오래 남은 것들을 모아 둡니다.'

export const metadata: Metadata = {
  title: '영감', // 사이트 이름은 layout의 title.template이 붙인다
  description,
  openGraph: { title: '영감 | 다미파파의 블로그', description, url: '/inspirations', images: ['/og-image.png'] },
  alternates: { canonical: '/inspirations', types: { 'application/rss+xml': '/rss.xml' } },
}

export default async function InspirationsPage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string | string[] }>
}) {
  const { tag: rawTag } = await searchParams
  const tag = typeof rawTag === 'string' && rawTag ? rawTag : null

  // ponytail: 200건 상한, 넘으면 페이지네이션 추가
  const rows = await prisma.inspiration.findMany({ orderBy: { createdAt: 'desc' }, take: 200 })
  const all: InspirationView[] = rows.map((r) => {
    const yt = youtubeId(r.url)
    return {
      id: r.id,
      url: r.url,
      title: r.title,
      source: r.source,
      image: r.image,
      line: r.line,
      note: r.note,
      tags: parseTags(r.tags),
      createdAt: r.createdAt.toISOString(),
      kind: yt ? '영상' : '글',
      thumb: yt ? `https://i.ytimg.com/vi/${yt}/mqdefault.jpg` : null,
    }
  })

  const summary = summarize(all, new Date())
  const items = tag ? all.filter((i) => i.tags.includes(tag)) : all
  const knownTags = [...new Set(all.flatMap((i) => i.tags))].sort()

  return <InspirationBoard items={items} summary={summary} tag={tag} knownTags={knownTags} />
}
