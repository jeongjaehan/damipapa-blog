import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { translatePost } from '@/lib/translate-post'

// POST /api/admin/posts/:id/translate - 관리자 전용. 글 하나를 en/ja/zh 로 다시 번역한다(이미 최신이어도).
// 공개 글만 번역한다. 비공개 글·비공개 카테고리 글은 OpenAI 로 보내지 않는다.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireAdmin(request)
  if (denied) return denied

  const id = Number((await params).id)
  if (!Number.isInteger(id)) return NextResponse.json({ message: '잘못된 글 번호입니다' }, { status: 400 })

  const results = await translatePost(id, { force: true })
  if (results === null) {
    return NextResponse.json({ message: '번역할 수 있는 공개 글이 아닙니다' }, { status: 404 })
  }
  return NextResponse.json({ postId: id, results })
}
