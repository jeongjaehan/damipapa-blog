import { headers } from 'next/headers'
import { DEFAULT_LOCALE, LOCALE_HEADER, isLocale, type Locale } from './config'

// 서버 컴포넌트·route handler 용. 미들웨어가 URL 접두사를 읽어 심은 요청 헤더에서 언어를 얻는다.
export async function getLocale(): Promise<Locale> {
  const value = (await headers()).get(LOCALE_HEADER)
  return isLocale(value) ? value : DEFAULT_LOCALE
}
