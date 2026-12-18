// 글 본문 AI 번역 — 순수 로직만. OpenAI/Prisma 호출은 app/api/posts/[id]/translate/route.ts 에.

import { TARGET_LOCALES, isTargetLocale, type TargetLocale } from './i18n/config'

// 번역 대상 언어는 lib/i18n/config.ts 의 LOCALES 에서 파생한다. 언어 목록을 여기서 따로 갖지 않는다.
export type Lang = TargetLocale
export const SUPPORTED_LANGS: Record<Lang, string> = {
  en: 'English',
  ja: 'Japanese',
  zh: 'Simplified Chinese',
}
export const LANGS: readonly Lang[] = TARGET_LOCALES
export const isSupportedLang = isTargetLocale

// 캐시된 번역이 현재 원문 기준인지. 원문 updatedAt 을 함께 저장해 두고 비교하므로
// 글 수정 경로가 몇 개든 무효화 코드를 따로 끼울 필요가 없다.
export function isFresh(
  cached: { sourceUpdatedAt: Date } | null,
  post: { updatedAt: Date },
) {
  return !!cached && cached.sourceUpdatedAt.getTime() === post.updatedAt.getTime()
}

export function translationPrompt(lang: Lang) {
  return `You translate Korean blog posts written in Markdown into ${SUPPORTED_LANGS[lang]}.
Rules:
- Translate only prose. Keep every Markdown structure exactly as-is: headings, lists, tables, blockquotes, links (URLs untouched), images, HTML tags, and mermaid blocks.
- Never translate or alter anything inside fenced code blocks or inline code.
- Keep proper nouns, product names, and technical terms in their conventional form for ${SUPPORTED_LANGS[lang]} readers.
- Respond with JSON only: {"title": "<translated title>", "content": "<translated markdown>"}`
}
