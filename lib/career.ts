import { promises as fs } from 'fs'
import { createHash } from 'crypto'
import path from 'path'
import { CareerData, Career } from '@/types'
import { DEFAULT_LOCALE, isTargetLocale, type Locale, type TargetLocale } from '@/lib/i18n/config'

const CAREER_FILE_PATH = path.join(process.cwd(), 'data', 'career.json')

// 번역본은 data/career.<lang>.json. 한국어 파일 내용의 해시(sourceHash)를 함께 저장해,
// 한국어 파일이 바뀌면 낡은 번역본은 자동으로 쓰이지 않는다.
export type CareerTranslationFile = CareerData & { sourceHash: string }

export const careerTranslationPath = (lang: TargetLocale) => path.join(process.cwd(), 'data', `career.${lang}.json`)

export const hashCareerSource = (text: string) => createHash('sha256').update(text).digest('hex')

/** 한국어 원본 파일의 원문 텍스트. 번역본의 sourceHash 는 이 텍스트의 해시다. 없으면 null. */
export async function readCareerSourceText(): Promise<string | null> {
  try {
    return await fs.readFile(CAREER_FILE_PATH, 'utf-8')
  } catch {
    return null
  }
}

/** 한국어 원본이 바뀌지 않았을 때만 번역본을 돌려준다. 없거나 낡았거나 깨졌으면 null. */
export async function readFreshCareerTranslation(lang: TargetLocale, sourceText: string): Promise<CareerTranslationFile | null> {
  try {
    const file = JSON.parse(await fs.readFile(careerTranslationPath(lang), 'utf-8')) as CareerTranslationFile
    return file.sourceHash === hashCareerSource(sourceText) && file.profile && Array.isArray(file.careers) ? file : null
  } catch {
    return null
  }
}

/** 방문자용: 언어에 맞는 프로필·경력. 번역본이 최신이 아니면 한국어. */
export async function readLocalizedCareerData(locale: Locale): Promise<CareerData> {
  if (locale === DEFAULT_LOCALE || !isTargetLocale(locale)) return readCareerData()
  const source = await readCareerSourceText()
  const translation = source === null ? null : await readFreshCareerTranslation(locale, source)
  if (!translation) return readCareerData()
  const { sourceHash: _sourceHash, ...data } = translation
  return data
}

/**
 * JSON 파일에서 경력 데이터 읽기
 */
export async function readCareerData(): Promise<CareerData> {
  try {
    const data = await fs.readFile(CAREER_FILE_PATH, 'utf-8')
    return JSON.parse(data)
  } catch (error) {
    console.error('Failed to read career data:', error)
    // 기본값 반환
    return {
      profile: {
        name: '다미파파',
        bio: '풀스택 개발자 | 블로그 운영자',
        email: 'contact@damipapa.com',
        linkedin: 'https://linkedin.com/in/damipapa',
        facebook: undefined,
      },
      careers: [],
    }
  }
}

/**
 * JSON 파일에 경력 데이터 쓰기
 */
export async function writeCareerData(data: CareerData): Promise<void> {
  await fs.writeFile(CAREER_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8')
}

/**
 * 경력을 시작일자 기준으로 내림차순 정렬 (최신이 위)
 */
export function sortCareers(careers: Career[]): Career[] {
  return [...careers].sort((a, b) => {
    // endDate가 null인 경우 (현재 진행중) 가장 위에 표시
    if (a.endDate === null && b.endDate === null) {
      return new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
    }
    if (a.endDate === null) return -1
    if (b.endDate === null) return 1
    
    return new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  })
}

/**
 * 날짜 범위 포맷팅 (예: "2020.03 - 2024.12")
 */
export function formatDateRange(startDate: string, endDate: string | null): string {
  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    return `${year}.${month}`
  }

  const start = formatDate(startDate)
  const end = endDate ? formatDate(endDate) : '현재'
  
  return `${start} - ${end}`
}

