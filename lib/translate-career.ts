// 프로필(data/career.json)의 번역. 서버·스크립트 전용이며 방문자 요청에서는 부르지 않는다.
//
// 번역하는 필드(자유 서술 텍스트만):
//   profile.bio
//   careers[].subtitle, description, summaryDescription, narrativeDescription
// 그대로 두는 필드: profile.name(이름), email, linkedin, facebook, avatar(연락처·URL),
//   careers[].id, startDate, endDate(날짜), title(회사명)
import { promises as fs } from 'fs'
import path from 'path'
import { translateJson } from '@/lib/openai-translate'
import {
  careerTranslationPath,
  hashCareerSource,
  readCareerSourceText,
  readFreshCareerTranslation,
  type CareerTranslationFile,
} from '@/lib/career'
import { LANGS, SUPPORTED_LANGS, type Lang } from '@/lib/translate'
import type { Career, CareerData } from '@/types'

const CAREER_TEXT_FIELDS = ['subtitle', 'description', 'summaryDescription', 'narrativeDescription'] as const

/** 번역할 문장을 키 → 텍스트로 모은다. 키는 경력 id 기반이라 순서가 바뀌어도 안정적이다. */
export function collectCareerTexts(data: CareerData): Record<string, string> {
  const texts: Record<string, string> = {}
  if (data.profile.bio?.trim()) texts['profile.bio'] = data.profile.bio
  for (const career of data.careers) {
    for (const field of CAREER_TEXT_FIELDS) {
      const value = career[field]
      if (typeof value === 'string' && value.trim()) texts[`career.${career.id}.${field}`] = value
    }
  }
  return texts
}

/** 번역된 문장을 원본 구조에 끼워 넣은 새 객체. 번역하지 않는 필드는 원본 그대로. */
export function applyCareerTexts(data: CareerData, texts: Record<string, string>): CareerData {
  return {
    profile: { ...data.profile, ...(texts['profile.bio'] !== undefined && { bio: texts['profile.bio'] }) },
    careers: data.careers.map((career): Career => {
      const next = { ...career }
      for (const field of CAREER_TEXT_FIELDS) {
        const translated = texts[`career.${career.id}.${field}`]
        if (translated !== undefined) next[field] = translated
      }
      return next
    }),
  }
}

export function careerPrompt(lang: Lang) {
  return `You translate parts of a Korean software developer's personal profile and résumé into ${SUPPORTED_LANGS[lang]}.
The user message is a JSON object whose values are Korean texts. Translate every value and return a JSON object with exactly the same keys.
Rules:
- Keep line breaks, bullet characters (•, -), numbering and Markdown markers (such as **bold**) exactly where they are.
- Keep company names, product names, technology names and numbers in their conventional form for ${SUPPORTED_LANGS[lang]} readers.
- Keep the first-person voice and the tone of each text. Do not add, drop or summarize anything.
- Respond with JSON only.`
}

export type TranslateTexts = (texts: Record<string, string>) => Promise<Record<string, string>>

const openAiTexts = (lang: Lang): TranslateTexts => async (texts) => {
  const parsed = await translateJson(careerPrompt(lang), texts)
  return Object.fromEntries(Object.entries(parsed).filter((e): e is [string, string] => typeof e[1] === 'string'))
}

/** 모든 키가 비지 않은 문자열로 돌아왔는지. 하나라도 빠지면 번역 전체를 버린다. */
export function allKeysTranslated(source: Record<string, string>, result: Record<string, string>): boolean {
  return Object.keys(source).every((key) => typeof result[key] === 'string' && result[key].trim() !== '')
}

export type CareerTranslationStatus =
  | { lang: Lang; status: 'translated' | 'fresh' }
  | { lang: Lang; status: 'failed' | 'discarded'; reason: string }

export interface TranslateCareerOptions {
  langs?: readonly Lang[]
  force?: boolean
  textsFor?: (lang: Lang) => TranslateTexts // 테스트용 주입
}

async function writeAtomically(file: string, content: string) {
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.tmp`)
  await fs.writeFile(tmp, content, 'utf-8')
  await fs.rename(tmp, file)
}

/** 프로필을 en/ja/zh 로 번역해 data/career.<lang>.json 으로 저장한다. 이미 최신인 언어는 건너뛴다. */
export async function translateCareer({ langs = LANGS, force = false, textsFor = openAiTexts }: TranslateCareerOptions = {}): Promise<CareerTranslationStatus[]> {
  const sourceText = await readCareerSourceText()
  if (sourceText === null) return []
  const hash = hashCareerSource(sourceText)
  const source = JSON.parse(sourceText) as CareerData
  const texts = collectCareerTexts(source)

  return Promise.all(
    langs.map(async (lang): Promise<CareerTranslationStatus> => {
      if (!force && (await readFreshCareerTranslation(lang, sourceText))) return { lang, status: 'fresh' }
      try {
        const translated = await textsFor(lang)(texts)
        if (!allKeysTranslated(texts, translated)) return { lang, status: 'failed', reason: 'some texts came back missing or empty' }
        // 번역하는 동안 한국어 원본이 다시 저장됐다면 이 번역은 이미 낡았다
        if ((await readCareerSourceText()) !== sourceText) return { lang, status: 'discarded', reason: 'career.json changed during translation' }
        const file: CareerTranslationFile = { ...applyCareerTexts(source, translated), sourceHash: hash }
        await writeAtomically(careerTranslationPath(lang), JSON.stringify(file, null, 2))
        return { lang, status: 'translated' }
      } catch (error) {
        return { lang, status: 'failed', reason: error instanceof Error ? error.message : String(error) }
      }
    }),
  )
}

let running = false
let again = false

/** 프로필 저장 직후 호출한다. 기다리지 않고, 실패해도 저장 응답에 영향이 없다. 연속 저장은 한 번 더 돌고 끝난다. */
export function translateCareerInBackground(): void {
  if (running) {
    again = true
    return
  }
  running = true
  translateCareer()
    .then((results) => {
      for (const r of results) if (r.status === 'failed' || r.status === 'discarded') console.error(`[translate] profile ${r.lang}: ${r.status} (${r.reason})`)
    })
    .catch((error) => console.error('[translate] profile:', error))
    .finally(() => {
      running = false
      if (again) {
        again = false
        translateCareerInBackground()
      }
    })
}
