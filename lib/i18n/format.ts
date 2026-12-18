import { format, formatDistanceToNow } from 'date-fns'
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

export function formatAgo(locale: Locale, iso: string): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true, locale: DATE_FNS[locale] })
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

const PROJECT_STATUSES = ['planning', 'in-progress', 'completed', 'launched', 'paused'] as const
type ProjectStatus = (typeof PROJECT_STATUSES)[number]

export function statusLabel(t: T, status: string): string {
  const known = (PROJECT_STATUSES as readonly string[]).includes(status)
  return known ? t(`status.${status as ProjectStatus}`) : t('status.unknown')
}
