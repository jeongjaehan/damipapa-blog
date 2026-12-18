// 언어 목록과 URL 규칙의 단일 출처. 서버·클라이언트·미들웨어·스크립트가 모두 여기서 읽는다.
// 순수 모듈이라 next/headers 같은 런타임 의존이 없다.

export const LOCALES = ['ko', 'en', 'ja', 'zh'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'ko'

// 미들웨어가 URL 접두사에서 읽은 언어를 앱에 넘기는 요청 헤더. 클라이언트가 보낸 값은 미들웨어가 지운다.
export const LOCALE_HEADER = 'x-locale'

// 번역 대상 언어 = 원문(ko)을 뺀 나머지
export type TargetLocale = Exclude<Locale, typeof DEFAULT_LOCALE>
export const TARGET_LOCALES = LOCALES.filter((l): l is TargetLocale => l !== DEFAULT_LOCALE)

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** 쿼리 파라미터 등 신뢰할 수 없는 값을 언어로. 알 수 없으면 ko. */
export function localeFromParam(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE
}

export function isTargetLocale(value: unknown): value is TargetLocale {
  return isLocale(value) && value !== DEFAULT_LOCALE
}

// <html lang>, hreflang 값
export const HTML_LANG: Record<Locale, string> = { ko: 'ko', en: 'en', ja: 'ja', zh: 'zh-Hans' }
// Open Graph locale
export const OG_LOCALE: Record<Locale, string> = { ko: 'ko_KR', en: 'en_US', ja: 'ja_JP', zh: 'zh_CN' }
// Intl / toLocaleString 용 BCP 47 태그
export const INTL_TAG: Record<Locale, string> = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN' }
// 언어 스위처 라벨. 항상 해당 언어 표기
export const LOCALE_LABEL: Record<Locale, string> = { ko: '한국어', en: 'EN', ja: '日本語', zh: '中文' }

// URL 접두사가 붙는 언어. 기본 언어(ko)는 접두사 없이 쓴다.
const PREFIXED = TARGET_LOCALES as readonly string[]

// 언어 접두사를 붙이지 않는 경로(첫 세그먼트 기준). 관리·인증·API·파일·피드는 언어와 무관하다.
const UNLOCALIZED = ['admin', 'auth', 'api', 'uploads', '_next', 'rss.xml', 'sitemap.xml', 'robots.txt', 'manifest.json']

function firstSegment(pathname: string): string {
  return pathname.split(/[/?#]/)[1] ?? ''
}

/** 경로 맨 앞 세그먼트가 en|ja|zh 일 때만 그 언어. `/english-post` 같은 경로는 ko. */
export function localeFromPathname(pathname: string): Locale {
  const seg = firstSegment(pathname)
  return PREFIXED.includes(seg) ? (seg as Locale) : DEFAULT_LOCALE
}

/** 언어 접두사를 떼어낸다. `/en` → `/`, `/en/posts/1` → `/posts/1`. 쿼리·해시는 그대로 둔다. */
export function stripLocale(pathname: string): string {
  const seg = firstSegment(pathname)
  if (!PREFIXED.includes(seg)) return pathname
  const rest = pathname.slice(seg.length + 1)
  return rest === '' || /^[?#]/.test(rest) ? `/${rest}` : rest
}

export function isLocalizablePath(pathname: string): boolean {
  return !UNLOCALIZED.includes(firstSegment(stripLocale(pathname)))
}

/**
 * 내부 링크에 언어 접두사를 붙인다. ko 는 그대로.
 * 외부 링크, 해시·쿼리만 있는 링크, 언어와 무관한 경로(/admin /auth /api /uploads /rss.xml …)는 손대지 않는다.
 */
export function localePath(locale: Locale, href: string): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href // 외부·프로토콜 상대·#해시·?쿼리·mailto: 등
  const bare = stripLocale(href)
  if (!isLocalizablePath(bare)) return bare
  if (locale === DEFAULT_LOCALE) return bare
  if (bare === '/') return `/${locale}`
  if (/^\/[?#]/.test(bare)) return `/${locale}${bare.slice(1)}`
  return `/${locale}${bare}`
}

/** 같은 페이지의 다른 언어 주소. 스위처가 쓴다. */
export function switchLocalePath(target: Locale, pathnameWithSearch: string): string {
  return localePath(target, stripLocale(pathnameWithSearch))
}
