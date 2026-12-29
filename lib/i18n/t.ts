import type { Locale } from './config'
import { ko, type Messages } from './messages/ko'
import { en } from './messages/en'
import { ja } from './messages/ja'
import { zh } from './messages/zh'

export type MessageKey = keyof Messages
export type Vars = Record<string, string | number>

const DICTIONARIES: Record<Locale, Messages> = { ko, en, ja, zh }

/** `{name}` 자리표시자를 채운다. 값이 없으면 자리표시자를 그대로 둔다. */
export function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match))
}

export function createT(locale: Locale) {
  const dict = DICTIONARIES[locale]
  const t = (key: MessageKey, vars?: Vars): string => interpolate(dict[key], vars)
  return t
}

export type T = ReturnType<typeof createT>
