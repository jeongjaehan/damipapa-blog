// 서버 전용 조회 함수. API 라우트와 서버 렌더링 페이지가 같은 쿼리를 쓰도록 한곳에 둔다.
import { cache } from 'react'
import { prisma } from '@/lib/db'
import { publicPostWhere } from '@/lib/post-filter'
import { freshTranslationLangs, getFreshTranslation, localizeTitles } from '@/lib/post-translations'
import { DEFAULT_LOCALE, type Locale, type TargetLocale } from '@/lib/i18n/config'
import type { BlogDashboardData, CategoryTree, CategoryWithChildren, PostDetail } from '@/types'

// 공개 글만 반환한다. 비공개 글(토큰·관리자 접근)은 null을 돌려 기존 클라이언트 흐름에 맡긴다.
// cache: generateMetadata와 페이지 본문이 한 요청에서 쿼리 한 번을 나눠 쓴다.
export const getPublicPost = cache(async (id: number): Promise<PostDetail | null> => {
  if (!Number.isInteger(id)) return null
  const post = await prisma.post.findFirst({
    where: { id, ...(await publicPostWhere()) },
    include: { author: true, category: { select: { id: true, name: true, slug: true, isPrivate: true } } },
  })
  if (!post) return null
  return {
    id: post.id,
    title: post.title,
    content: post.content,
    tags: post.tags ? JSON.parse(post.tags) : [],
    // 이메일은 HTML에 실리므로 내보내지 않는다
    author: {
      id: post.author.id,
      email: '',
      name: post.author.name,
      role: post.author.role as 'USER' | 'ADMIN',
      createdAt: post.author.createdAt.toISOString(),
      updatedAt: post.author.updatedAt.toISOString(),
    },
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    viewCount: post.viewCount,
    isPrivate: false,
    categoryId: post.categoryId,
    category: post.category,
  }
})

export interface LocalizedPost {
  /** 화면에 보여 줄 글. 최신 번역이 있으면 제목·본문이 번역문 */
  post: PostDetail
  /** 한국어 원문 */
  original: PostDetail
  /** ko 면 null, 번역을 보여 주면 translated, 번역이 없어 원문을 보여 주면 missing */
  notice: 'translated' | 'missing' | null
  /** 최신 번역이 있는 언어들(hreflang 용) */
  translatedLangs: TargetLocale[]
}

// 공개 글 하나를 요청 언어로. 번역은 공개 조건과 함께 읽으므로 비공개 글의 번역은 나가지 않는다.
export const getLocalizedPost = cache(async (id: number, locale: Locale): Promise<LocalizedPost | null> => {
  const original = await getPublicPost(id)
  if (!original) return null
  const translatedLangs = await freshTranslationLangs(original)
  if (locale === DEFAULT_LOCALE) return { post: original, original, notice: null, translatedLangs }
  const translation = translatedLangs.includes(locale as TargetLocale) ? await getFreshTranslation(original, locale as TargetLocale) : null
  return {
    post: translation ? { ...original, title: translation.title, content: translation.content } : original,
    original,
    notice: translation ? 'translated' : 'missing',
    translatedLangs,
  }
})

export async function getRecentPublicPosts(take: number) {
  return prisma.post.findMany({
    where: await publicPostWhere(),
    select: { id: true, title: true, content: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take,
  })
}

// 마크다운·HTML 기호를 걷어낸 본문 앞부분. 메타 설명과 RSS 요약에 쓴다.
export function excerpt(content: string, length: number): string {
  return content
    .replace(/```[\s\S]*?```/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, length)
}

export async function getDashboardData(isAdmin: boolean, locale: Locale = DEFAULT_LOCALE): Promise<BlogDashboardData> {
  const where = isAdmin ? {} : await publicPostWhere()
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const include = {
    author: { select: { name: true } },
    category: { select: { id: true, name: true, slug: true } },
  }

  const [totalPosts, totalViewsData, recentPosts, popularPosts, todayVisitors, totalVisitors] = await Promise.all([
    prisma.post.count({ where }),
    prisma.post.aggregate({ where, _sum: { viewCount: true } }),
    prisma.post.findMany({ where, include, orderBy: { createdAt: 'desc' }, take: 5 }),
    prisma.post.findMany({ where, include, orderBy: { viewCount: 'desc' }, take: 5 }),
    prisma.postView.findMany({ where: { viewedAt: { gte: todayStart } }, select: { ipAddress: true }, distinct: ['ipAddress'] }),
    prisma.postView.findMany({ select: { ipAddress: true }, distinct: ['ipAddress'] }),
  ])

  const formatPosts = async (posts: typeof recentPosts) =>
    (await localizeTitles(posts, locale)).map((post) => ({
      id: post.id,
      title: post.title,
      tags: post.tags ? JSON.parse(post.tags) : [],
      authorName: post.author.name,
      createdAt: post.createdAt.toISOString(),
      updatedAt: post.updatedAt.toISOString(),
      viewCount: post.viewCount,
      commentCount: 0,
      isPrivate: post.isPrivate,
      categoryId: post.category?.id ?? null,
      categoryName: post.category?.name ?? null,
      categorySlug: post.category?.slug ?? null,
    }))

  return {
    totalPosts,
    totalViews: totalViewsData._sum.viewCount ?? 0,
    todayVisitors: todayVisitors.length,
    totalVisitors: totalVisitors.length,
    recentPosts: await formatPosts(recentPosts),
    popularPosts: await formatPosts(popularPosts),
  }
}

export async function getCategoryTreeData(includePrivate: boolean): Promise<CategoryTree> {
  const postFilter = includePrivate ? {} : { isPrivate: false }
  const [categories, uncategorizedCount] = await Promise.all([
    prisma.category.findMany({
      where: postFilter,
      include: { _count: { select: { posts: { where: postFilter } } } },
      orderBy: [{ depth: 'asc' }, { order: 'asc' }],
    }),
    prisma.post.count({ where: { categoryId: null, ...postFilter } }),
  ])

  const build = (parentId: number | null): CategoryWithChildren[] =>
    categories
      .filter((cat) => cat.parentId === parentId)
      .sort((a, b) => a.order - b.order)
      .map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        isPrivate: cat.isPrivate,
        order: cat.order,
        depth: cat.depth,
        parentId: cat.parentId,
        createdAt: cat.createdAt.toISOString(),
        updatedAt: cat.updatedAt.toISOString(),
        postCount: cat._count.posts,
        children: build(cat.id),
      }))

  return { categories: build(null), uncategorizedCount }
}
