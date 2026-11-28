import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { parseInspirationInput } from '@/lib/inspiration'

type Ctx = { params: Promise<{ id: string }> }

async function parseId(ctx: Ctx): Promise<number | null> {
  const { id } = await ctx.params
  return /^\d+$/.test(id) ? Number(id) : null
}

const notFound = () => NextResponse.json({ message: '기록을 찾을 수 없습니다' }, { status: 404 })

export async function PUT(request: Request, ctx: Ctx) {
  const denied = requireAdmin(request)
  if (denied) return denied

  try {
    const id = await parseId(ctx)
    if (id === null) return NextResponse.json({ message: '잘못된 ID입니다' }, { status: 400 })

    const body = await request.json().catch(() => null)
    const parsed = parseInspirationInput(body)
    if (!parsed.ok) return NextResponse.json({ message: parsed.message }, { status: 400 })

    const result = await prisma.inspiration.updateMany({ where: { id }, data: parsed.data })
    if (result.count === 0) return notFound()
    return NextResponse.json(await prisma.inspiration.findUnique({ where: { id } }))
  } catch (error) {
    console.error('Update inspiration error:', error)
    return NextResponse.json({ message: '서버 오류가 발생했습니다' }, { status: 500 })
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  const denied = requireAdmin(request)
  if (denied) return denied

  try {
    const id = await parseId(ctx)
    if (id === null) return NextResponse.json({ message: '잘못된 ID입니다' }, { status: 400 })

    const result = await prisma.inspiration.deleteMany({ where: { id } })
    if (result.count === 0) return notFound()
    return NextResponse.json({ message: '삭제되었습니다' })
  } catch (error) {
    console.error('Delete inspiration error:', error)
    return NextResponse.json({ message: '서버 오류가 발생했습니다' }, { status: 500 })
  }
}
