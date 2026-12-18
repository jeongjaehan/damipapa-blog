import { HTML_LANG, LOCALES, localePath, type Locale } from './config'

const FEED = { 'application/rss+xml': '/rss.xml' }

/**
 * hreflang 묶음. 한국어는 접두사 없는 주소, x-default 는 항상 한국어.
 * languages 에 넘긴 언어만 들어간다(번역이 없는 언어는 넣지 않는다).
 */
export function languageAlternates(path: string, languages: readonly Locale[] = LOCALES) {
  const entries = languages.map((l) => [HTML_LANG[l], localePath(l, path)] as const)
  return { ...Object.fromEntries(entries), 'x-default': localePath('ko', path) }
}

export function pageAlternates(path: string, locale: Locale, languages: readonly Locale[] = LOCALES) {
  return { canonical: localePath(locale, path), languages: languageAlternates(path, languages), types: FEED }
}
