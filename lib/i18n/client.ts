'use client'

import { useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { localeFromPathname, type Locale } from './config'
import { createT } from './t'

// 클라이언트 컴포넌트 용. usePathname() 은 (미들웨어가 다시 쓰기 전) 브라우저 URL 을 돌려주므로 접두사로 언어를 읽는다.
export function useLocale(): Locale {
  return localeFromPathname(usePathname() ?? '/')
}

/** 클라이언트 컴포넌트용 번역 함수. 현재 URL 의 언어를 따른다. */
export function useT() {
  const locale = useLocale()
  return useMemo(() => createT(locale), [locale])
}
