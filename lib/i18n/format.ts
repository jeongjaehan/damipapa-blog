import { format } from 'date-fns'
import { enUS, ja, ko, zhCN } from 'date-fns/locale'
import type { Locale as DateFnsLocale } from 'date-fns'
import { INTL_TAG, type Locale } from './config'
import type { T } from './t'

const DATE_FNS: Record<Locale, DateFnsLocale> = { ko, en: enUS, ja, zh: zhCN }

const FULL_DATE_PATTERN: Record<Locale, string> = {
  ko: 'yyyy년 MM월 dd일 HH:mm',
  en: 'MMM d, yyyy HH:mm',
  ja: 'yyyy年M月d日 HH:mm',
  zh: 'yyyy年M月d日 HH:mm',
}

/** 시간 없이 날짜만. 목록과 글 머리에 쓴다. */
export function formatDay(locale: Locale, date: Date | string): string {
  return format(new Date(date), FULL_DATE_PATTERN[locale].replace(' HH:mm', ''), { locale: DATE_FNS[locale] })
}

export function formatFullDate(locale: Locale, iso: string): string {
  return format(new Date(iso), FULL_DATE_PATTERN[locale], { locale: DATE_FNS[locale] })
}

/** '2026-12-19' 형태(시간대 없는 날짜)를 언어에 맞게. 입력 형식이 아니면 그대로 돌려준다. */
export function formatYmd(locale: Locale, ymd: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(INTL_TAG[locale], {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

/** '2026-12' → '2026년 12월' / 'December 2026' */
export function formatYearMonth(locale: Locale, year: number, month: number): string {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(INTL_TAG[locale], {
    year: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
}

export function formatNumber(locale: Locale, n: number): string {
  return n.toLocaleString(INTL_TAG[locale])
}

export function formatReadingTime(t: T, minutes: number): string {
  if (minutes < 1) return t('read.lessThanMin')
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60
    return rest === 0 ? t('read.hours', { hours }) : t('read.hoursMinutes', { hours, minutes: rest })
  }
  return t('read.minutes', { minutes })
}
