import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { fetchPreview } from '@/lib/inspiration-preview'

export async function POST(request: Request) {
  const denied = requireAdmin(request)
  if (denied) return denied

  const body = await request.json().catch(() => null)
  const url = typeof body?.url === 'string' ? body.url.trim() : ''
  if (!url || url.length > 2048) return NextResponse.json({ message: '주소가 올바르지 않습니다' }, { status: 400 })

  const preview = await fetchPreview(url)
  if (!preview) {
    return NextResponse.json({ message: '정보를 불러오지 못했습니다. 직접 입력해 주세요.' }, { status: 422 })
  }
  return NextResponse.json(preview)
}
