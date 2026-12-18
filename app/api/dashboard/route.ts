import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { getDashboardData } from '@/lib/posts'
import { localeFromParam } from '@/lib/i18n/config'

// GET /api/dashboard - 대시보드 데이터 조회
export async function GET(request: NextRequest) {
  try {
    // admin=true는 관리자 토큰이 함께 올 때만 인정한다 (비공개 글 정보 포함)
    const isAdmin = request.nextUrl.searchParams.get('admin') === 'true' && !requireAdmin(request)
    return NextResponse.json(await getDashboardData(isAdmin, localeFromParam(request.nextUrl.searchParams.get('lang'))))
  } catch (error) {
    console.error('Dashboard data error:', error)
    return NextResponse.json(
      { message: '대시보드 데이터 조회 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}
