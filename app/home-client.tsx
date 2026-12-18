'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import LocaleLink from '@/components/common/LocaleLink'
import { useLocale, useT } from '@/lib/i18n/client'
import { localePath } from '@/lib/i18n/config'
import { formatYmd } from '@/lib/i18n/format'
import { getCategoryTree, getBlogDashboard, getPosts } from '@/services/api'
import { CategoryTree as CategoryTreeType, BlogDashboardData, PostSummary, PageResponse } from '@/types'
import { useAuth } from '@/contexts/AuthContext'
import Loading from '@/components/common/Loading'
import CategoryTree from '@/components/category/CategoryTree'
import BlogDashboard from '@/components/dashboard/BlogDashboard'
import PostingHeatmap from '@/components/dashboard/PostingHeatmap'
import PostList from '@/components/post/PostList'

function PopularList({ posts }: { posts: PostSummary[] }) {
  const t = useT()
  if (posts.length === 0) return null

  return (
    <section>
      <h3 className="border-b border-border pb-1 text-sm font-bold">{t('home.popular')}</h3>
      <ol className="mt-2 space-y-1.5 text-sm">
        {posts.slice(0, 5).map((post, i) => (
          <li key={post.id} className="flex gap-2">
            <span className="shrink-0 tabular-nums text-muted-foreground">{i + 1}.</span>
            <LocaleLink
              href={`/posts/${post.id}`}
              className="text-foreground underline visited:text-link-visited hover:text-link"
            >
              {post.title}
            </LocaleLink>
          </li>
        ))}
      </ol>
    </section>
  )
}

interface HomeProps {
  // 서버가 미리 읽은 공개 데이터. 관리자로 로그인하면 비공개 포함본으로 다시 불러온다.
  initialCategories: CategoryTreeType | null
  initialDashboard: BlogDashboardData | null
}

function HomeContent({ initialCategories, initialDashboard }: HomeProps) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const t = useT()
  const locale = useLocale()
  const { isAdmin } = useAuth()
  const tag = searchParams.get('tag')
  const dateParam = searchParams.get('date')

  const [categoryData, setCategoryData] = useState<CategoryTreeType | null>(initialCategories)
  const [dashboardData, setDashboardData] = useState<BlogDashboardData | null>(initialDashboard)
  const hasInitial = !!(initialCategories && initialDashboard)
  const [loading, setLoading] = useState(!hasInitial)

  // 태그 / 날짜 필터링 모드 공용 상태
  const [tagPosts, setTagPosts] = useState<PostSummary[]>([])
  const [tagLoading, setTagLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [currentPage, setCurrentPage] = useState(0)

  // 초기 데이터 로드 (관리자 상태에 따라 다른 데이터 로드)
  useEffect(() => {
    if (!isAdmin && hasInitial) return
    const loadData = async () => {
      try {
        const [categories, dashboard] = await Promise.all([
          getCategoryTree(isAdmin), // 관리자면 비공개 카테고리도 포함
          getBlogDashboard(isAdmin, locale), // 관리자면 비공개 포스트도 포함
        ])
        setCategoryData(categories)
        setDashboardData(dashboard)
      } catch (error) {
        console.error('데이터 로딩 실패:', error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [isAdmin, hasInitial, locale])

  // 태그 / 날짜 필터링 시 포스트 로드
  useEffect(() => {
    if (tag || dateParam) {
      const loadFilteredPosts = async () => {
        setTagLoading(true)
        try {
          const data = await getPosts(0, 10, tag || undefined, undefined, dateParam || undefined, locale)
          setTagPosts(data.content)
          setHasMore(!data.last)
          setCurrentPage(0)
        } catch (error) {
          console.error('필터 포스트 로딩 실패:', error)
        } finally {
          setTagLoading(false)
        }
      }
      loadFilteredPosts()
    }
  }, [tag, dateParam, locale])

  if (loading) {
    return <Loading />
  }

  // 태그 / 날짜 필터링 모드
  if (tag || dateParam) {
    const filterTitle = dateParam ? t('home.dateFilterTitle') : t('home.tagFilterTitle')
    const filterBadge = dateParam ? formatYmd(locale, dateParam) : `#${tag}`
    const emptyMessage = dateParam
      ? t('home.noPostsOnDate', { date: filterBadge })
      : t('home.noResults')

    return (
      <div>
        <h1 className="text-2xl font-bold">
          {filterTitle}
          <span className="ml-2 font-normal text-muted-foreground">{filterBadge}</span>
        </h1>
        <p className="mt-1 text-sm">
          <button
            onClick={() => router.push(localePath(locale, '/'))}
            className="text-link hover:underline"
          >
            {t('common.backHome')}
          </button>
        </p>

        <div className="mt-8">
          {tagLoading ? (
            <Loading />
          ) : tagPosts.length === 0 ? (
            <p className="py-8 text-sm text-muted-foreground">{emptyMessage}</p>
          ) : (
            <PostList
              initialData={{
                content: tagPosts,
                page: currentPage,
                totalPages: 0,
                last: !hasMore
              } as PageResponse<PostSummary>}
              isLoading={false}
              hasMore={hasMore}
            />
          )}
        </div>

        <aside className="mt-12 border-t border-border pt-6">
          {categoryData && (
            <CategoryTree
              categories={categoryData.categories}
              uncategorizedCount={categoryData.uncategorizedCount}
              showPrivate={isAdmin}
            />
          )}
        </aside>
      </div>
    )
  }

  // 기본 대시보드 모드
  return (
    <div>
      <h1 className="text-2xl font-bold">{t('site.title')}</h1>

      {dashboardData && <BlogDashboard data={dashboardData} />}

      <aside className="mt-14 border-t border-border pt-6 space-y-8">
        {dashboardData && <PopularList posts={dashboardData.popularPosts} />}

        {categoryData && (
          <CategoryTree
            categories={categoryData.categories}
            uncategorizedCount={categoryData.uncategorizedCount}
            showPrivate={isAdmin}
          />
        )}
      </aside>

      <section className="mt-12 border-t border-border pt-6">
        <h2 className="text-base font-bold">{t('home.heatmapTitle')}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{t('home.heatmapSubtitle')}</p>
        <div className="mt-4">
          <PostingHeatmap isAdmin={isAdmin} />
        </div>
      </section>
    </div>
  )
}

export default function HomeClient(props: HomeProps) {
  return (
    <Suspense fallback={<Loading />}>
      <HomeContent {...props} />
    </Suspense>
  )
}
