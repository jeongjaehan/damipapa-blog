import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { getCategoryTreeData } from '@/lib/posts'

// GET /api/categories - 공개 카테고리 트리 조회
export async function GET(request: NextRequest) {
  try {
    // includePrivate=true는 관리자 토큰이 함께 올 때만 인정한다
    const includePrivate = request.nextUrl.searchParams.get('includePrivate') === 'true' && !requireAdmin(request)
    return NextResponse.json(await getCategoryTreeData(includePrivate))
  } catch (error) {
    console.error('Get categories error:', error)
    return NextResponse.json(
      { message: '카테고리 조회 중 오류가 발생했습니다' },
      { status: 500 }
    )
  }
}

