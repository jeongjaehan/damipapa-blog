import { prisma } from '@/lib/db'

// 비공개 글과 비공개 카테고리 소속 글을 뺀 조건. 공개 조회·번역·사이트맵이 모두 이 조건을 쓴다.
// (lib/posts.ts 는 react 의 cache() 에 기대 스크립트에서 불러올 수 없어 이 조건만 따로 둔다.)
export async function publicPostWhere() {
  const privateCategories = await prisma.category.findMany({ where: { isPrivate: true }, select: { id: true } })
  return {
    isPrivate: false,
    OR: [{ categoryId: null }, { categoryId: { notIn: privateCategories.map((c) => c.id) } }],
  }
}
