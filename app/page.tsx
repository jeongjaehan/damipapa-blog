import type { Metadata } from 'next'
import HomeClient from './home-client'
import { getCategoryTreeData, getDashboardData } from '@/lib/posts'
import { getLocale } from '@/lib/i18n/server'
import { pageAlternates } from '@/lib/i18n/alternates'

// 오늘 방문자 수 등이 들어가므로 요청마다 그린다
export const dynamic = 'force-dynamic'

// 홈은 네 언어 모두 있으므로 hreflang 에 전부 넣는다. 제목·설명은 layout 이 언어에 맞춰 준다.
export async function generateMetadata(): Promise<Metadata> {
  return { alternates: pageAlternates('/', await getLocale()) }
}

export default async function Home() {
  const locale = await getLocale()
  // DB 조회가 실패해도 페이지는 뜨게 하고, 브라우저가 API로 다시 불러온다
  const [categories, dashboard] = await Promise.all([
    getCategoryTreeData(false).catch(() => null),
    getDashboardData(false, locale).catch(() => null),
  ])
  return <HomeClient initialCategories={categories} initialDashboard={dashboard} />
}
