// 번역된 글을 "읽는" 쪽. 방문자 요청에서 쓰며 OpenAI 를 부르지 않는다.
import { prisma } from '@/lib/db'
import { publicPostWhere } from '@/lib/post-filter'
import { DEFAULT_LOCALE, TARGET_LOCALES, isTargetLocale, type Locale, type TargetLocale } from '@/lib/i18n/config'
import { isFresh } from '@/lib/translate'

// 번역 행은 항상 공개 글 조건(publicPostWhere)과 함께 읽는다.
// 글이 비공개로 바뀌면 남아 있는 번역 행도 더는 나가지 않는다.

/** 현재 원문(updatedAt) 기준으로 최신인 번역 한 건. 없거나 낡았거나 글이 공개가 아니면 null. */
export async function getFreshTranslation(post: { id: number; updatedAt: Date | string }, lang: TargetLocale) {
  const row = await prisma.postTranslation.findFirst({
    where: { postId: post.id, lang, post: await publicPostWhere() },
  })
  return row && isFresh(row, { updatedAt: new Date(post.updatedAt) }) ? row : null
}

/** 최신 번역이 있는 언어들. hreflang 과 사이트맵이 쓴다. */
export async function freshTranslationLangs(post: { id: number; updatedAt: Date | string }): Promise<TargetLocale[]> {
  const rows = await prisma.postTranslation.findMany({
    where: { postId: post.id, post: await publicPostWhere() },
    select: { lang: true, sourceUpdatedAt: true },
  })
  const updatedAt = new Date(post.updatedAt)
  return TARGET_LOCALES.filter((lang) => rows.some((r) => r.lang === lang && isFresh(r, { updatedAt })))
}

/**
 * 글 목록의 제목을 요청 언어로 바꾼다. 최신 번역이 있으면 번역 제목, 없으면 한국어 제목.
 * 홈·카테고리·검색 등 모든 목록이 이 함수 하나로 제목을 얻는다.
 */
export async function localizeTitles<T extends { id: number; title: string; updatedAt: Date | string }>(
  rows: T[],
  locale: Locale,
): Promise<T[]> {
  if (locale === DEFAULT_LOCALE || !isTargetLocale(locale) || rows.length === 0) return rows
  const translations = await prisma.postTranslation.findMany({
    where: { lang: locale, postId: { in: rows.map((r) => r.id) }, post: await publicPostWhere() },
    select: { postId: true, title: true, sourceUpdatedAt: true },
  })
  const byPost = new Map(translations.map((t) => [t.postId, t]))
  return rows.map((row) => {
    const t = byPost.get(row.id)
    return t && isFresh(t, { updatedAt: new Date(row.updatedAt) }) ? { ...row, title: t.title } : row
  })
}

/** 공개 글 여러 편의 "최신 번역이 있는 언어" 를 한 번의 쿼리로. 사이트맵이 쓴다. */
export async function freshTranslationsByPost(
  posts: { id: number; updatedAt: Date }[],
): Promise<Map<number, TargetLocale[]>> {
  const rows = await prisma.postTranslation.findMany({
    where: { postId: { in: posts.map((p) => p.id) }, post: await publicPostWhere() },
    select: { postId: true, lang: true, sourceUpdatedAt: true },
  })
  const result = new Map<number, TargetLocale[]>()
  for (const post of posts) {
    const langs = TARGET_LOCALES.filter((lang) =>
      rows.some((r) => r.postId === post.id && r.lang === lang && isFresh(r, post)),
    )
    if (langs.length > 0) result.set(post.id, langs)
  }
  return result
}
