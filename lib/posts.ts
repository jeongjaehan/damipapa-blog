// 서버 전용 조회 함수. API 라우트와 서버 렌더링 페이지가 같은 쿼리를 쓰도록 한곳에 둔다.
import { cache } from 'react'
import { prisma } from '@/lib/db'
import type { BlogDashboardData, CategoryTree, CategoryWithChildren, PostDetail } from '@/types'

// 비공개 글과 비공개 카테고리 소속 글을 뺀 조건
async function publicPostWhere() {
  const privateCategories = await prisma.category.findMany({ where: { isPrivate: true }, select: { id: true } })
  return {
    isPrivate: false,
    OR: [{ categoryId: null }, { categoryId: { notIn: privateCategories.map((c) => c.id) } }],
  }
}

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

export async function getDashboardData(isAdmin: boolean): Promise<BlogDashboardData> {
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

  const formatPosts = (posts: typeof recentPosts) =>
    posts.map((post) => ({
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
    recentPosts: formatPosts(recentPosts),
    popularPosts: formatPosts(popularPosts),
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
