import { MetadataRoute } from 'next'
import { prisma } from '@/lib/db'
import { publicPostWhere } from '@/lib/post-filter'
import { freshTranslationsByPost } from '@/lib/post-translations'
import { LOCALES, localePath } from '@/lib/i18n/config'

async function fetchPosts() {
  try {
    const posts = await prisma.post.findMany({
      where: await publicPostWhere(), // 공개 포스트만 (비공개 카테고리 포함)
      select: {
        id: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })
    return { posts, translated: await freshTranslationsByPost(posts) }
  } catch (error) {
    console.error('Failed to fetch posts for sitemap:', error)
    return { posts: [], translated: new Map() } // 에러 발생 시 빈 배열 반환
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
  const { posts, translated } = await fetchPosts()

  // 홈은 네 언어 모두 있다
  const homePages: MetadataRoute.Sitemap = LOCALES.map((locale) => ({
    url: `${baseUrl}${localePath(locale, '/')}`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: locale === 'ko' ? 1 : 0.9,
  }))

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/career`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tags`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/inspirations`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.6,
    },
  ]

  // 한국어 글은 모두, 번역 글은 최신 번역이 있는 언어만
  const postPages: MetadataRoute.Sitemap = posts.flatMap((post) => {
    const langs = ['ko' as const, ...(translated.get(post.id) ?? [])]
    return langs.map((locale) => ({
      url: `${baseUrl}${localePath(locale, `/posts/${post.id}`)}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: 'monthly' as const,
      priority: locale === 'ko' ? 0.6 : 0.5,
    }))
  })

  return [...homePages, ...staticPages, ...postPages]
}
