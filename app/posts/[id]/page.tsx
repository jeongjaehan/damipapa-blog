import type { Metadata } from 'next'
import PostPageClient from './page-client'
import { excerpt, getPublicPost } from '@/lib/posts'

// 글 수정이 바로 보이도록 요청마다 DB에서 읽는다
export const dynamic = 'force-dynamic'

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
const siteTitle = '다미파파의 블로그'
const feed = { types: { 'application/rss+xml': '/rss.xml' } }

function firstImage(content: string): string | null {
  const src = content.match(/!\[.*?\]\((.*?)\)/)?.[1] ?? content.match(/<img[^>]+src=["']([^"']+)["']/)?.[1]
  if (!src) return null
  return /^https?:\/\//.test(src) ? src : `${baseUrl}/${src.replace(/^\//, '')}`
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const post = await getPublicPost(Number(id))
  const postUrl = `${baseUrl}/posts/${id}`

  // 비공개이거나 없는 글: 제목을 드러내지 않고 색인도 막는다
  if (!post) {
    return { title: '포스트', robots: { index: false, follow: false }, alternates: feed }
  }

  const description = excerpt(post.content, 160) || siteTitle
  const ogImage = firstImage(post.content) || `${baseUrl}/api/og/${id}`

  return {
    title: post.title, // 사이트 이름은 layout의 title.template이 붙인다
    description,
    keywords: post.tags,
    authors: [{ name: post.author.name }],
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      url: postUrl,
      siteName: siteTitle,
      locale: 'ko_KR',
      publishedTime: post.createdAt,
      modifiedTime: post.updatedAt,
      authors: [post.author.name],
      tags: post.tags,
      images: [{ url: ogImage, width: 1200, height: 630, alt: post.title }],
    },
    twitter: { card: 'summary_large_image', title: post.title, description, images: [ogImage] },
    alternates: { canonical: postUrl, ...feed },
  }
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const post = await getPublicPost(Number(id))
  if (!post) return <PostPageClient postId={id} />

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    datePublished: post.createdAt,
    dateModified: post.updatedAt,
    author: { '@type': 'Person', name: post.author.name },
    mainEntityOfPage: `${baseUrl}/posts/${id}`,
  }

  return (
    <>
      {/* 글 제목에 </script>가 있어도 태그가 닫히지 않도록 < 를 이스케이프 */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <PostPageClient postId={id} initialPost={post} />
    </>
  )
}
