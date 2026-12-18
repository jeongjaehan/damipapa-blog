'use client'

import { usePathname } from 'next/navigation'
import { localeFromPathname, type Locale } from './config'

// 클라이언트 컴포넌트 용. usePathname() 은 (미들웨어가 다시 쓰기 전) 브라우저 URL 을 돌려주므로 접두사로 언어를 읽는다.
export function useLocale(): Locale {
  return localeFromPathname(usePathname() ?? '/')
}
