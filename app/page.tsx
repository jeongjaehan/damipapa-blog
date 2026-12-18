import HomeClient from './home-client'
import { getCategoryTreeData, getDashboardData } from '@/lib/posts'
import { getLocale } from '@/lib/i18n/server'

// 오늘 방문자 수 등이 들어가므로 요청마다 그린다
export const dynamic = 'force-dynamic'

export default async function Home() {
  const locale = await getLocale()
  // DB 조회가 실패해도 페이지는 뜨게 하고, 브라우저가 API로 다시 불러온다
  const [categories, dashboard] = await Promise.all([
    getCategoryTreeData(false).catch(() => null),
    getDashboardData(false, locale).catch(() => null),
  ])
  return <HomeClient initialCategories={categories} initialDashboard={dashboard} />
}
