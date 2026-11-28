import { excerpt, getRecentPublicPosts } from '@/lib/posts'

export const dynamic = 'force-dynamic'

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export async function GET() {
  const posts = await getRecentPublicPosts(30)
  const items = posts
    .map(
      (p) => `<item>
<title>${esc(p.title)}</title>
<link>${baseUrl}/posts/${p.id}</link>
<guid isPermaLink="true">${baseUrl}/posts/${p.id}</guid>
<pubDate>${p.createdAt.toUTCString()}</pubDate>
<description>${esc(excerpt(p.content, 300))}</description>
</item>`
    )
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>다미파파의 블로그</title>
<link>${baseUrl}</link>
<description>개발, 기술, 일상에 대한 이야기를 공유합니다.</description>
<language>ko</language>
${items}
</channel></rss>`

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  })
}
