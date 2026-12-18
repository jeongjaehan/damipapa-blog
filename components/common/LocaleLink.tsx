'use client'

import Link from 'next/link'
import type { ComponentProps } from 'react'
import { useLocale } from '@/lib/i18n/client'
import { localePath } from '@/lib/i18n/config'

// 방문자용 화면의 내부 링크. 현재 언어 접두사를 붙여 준다. 관리자 화면은 next/link 를 그대로 쓴다.
export default function LocaleLink({ href, ...props }: ComponentProps<typeof Link>) {
  const locale = useLocale()
  const localized =
    typeof href === 'string'
      ? localePath(locale, href)
      : { ...href, pathname: href.pathname ? localePath(locale, href.pathname) : href.pathname }
  return <Link href={localized} {...props} />
}
