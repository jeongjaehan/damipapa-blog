import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { parseInspirationInput } from '@/lib/inspiration'

export async function POST(request: Request) {
  const denied = requireAdmin(request)
  if (denied) return denied

  try {
    const body = await request.json().catch(() => null)
    const parsed = parseInspirationInput(body)
    if (!parsed.ok) return NextResponse.json({ message: parsed.message }, { status: 400 })

    const item = await prisma.inspiration.create({ data: parsed.data })
    return NextResponse.json(item)
  } catch (error) {
    console.error('Create inspiration error:', error)
    return NextResponse.json({ message: '서버 오류가 발생했습니다' }, { status: 500 })
  }
}
