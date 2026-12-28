'use client'

import { Suspense } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { LOCALES, LOCALE_LABEL, HTML_LANG, switchLocalePath, type Locale } from '@/lib/i18n/config'
import { useLocale, useT } from '@/lib/i18n/client'

function Links({ search }: { search: string }) {
  const locale = useLocale()
  const t = useT()
  const pathname = usePathname() ?? '/'

  return (
    <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground" translate="no" aria-label={t('header.language')}>
      {LOCALES.map((code: Locale, i) => (
        <span key={code} className="flex items-center gap-x-2">
          {i > 0 && <span aria-hidden="true" className="text-border">|</span>}
          {/* 전체 페이지 로드: <html lang> 과 루트 레이아웃을 새 언어로 다시 그린다 */}
          <a
            href={switchLocalePath(code, pathname + search)}
            lang={HTML_LANG[code]}
            hrefLang={HTML_LANG[code]}
            aria-current={code === locale ? 'true' : undefined}
            className={code === locale ? 'font-bold text-foreground' : 'text-muted-foreground hover:text-foreground'}
          >
            {LOCALE_LABEL[code]}
          </a>
        </span>
      ))}
    </p>
  )
}

function WithSearch() {
  const query = useSearchParams().toString()
  return <Links search={query ? `?${query}` : ''} />
}

export default function LanguageSwitcher() {
  return (
    <Suspense fallback={<Links search="" />}>
      <WithSearch />
    </Suspense>
  )
}
