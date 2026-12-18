// 글 본문 AI 번역의 순수 로직. OpenAI/Prisma 호출은 lib/translate-post.ts 에 있고 여기서는 부르지 않는다.
// 마크다운을 블록 경계에서 잘라(펜스 코드 블록은 절대 가르지 않는다) 조각별로 번역하고 다시 이어 붙인다.

import { TARGET_LOCALES, isTargetLocale, type TargetLocale } from './i18n/config'

// 번역 대상 언어는 lib/i18n/config.ts 의 LOCALES 에서 파생한다. 언어 목록을 여기서 따로 갖지 않는다.
export type Lang = TargetLocale
export const SUPPORTED_LANGS: Record<Lang, string> = {
  en: 'English',
  ja: 'Japanese',
  zh: 'Simplified Chinese',
}
export const LANGS: readonly Lang[] = TARGET_LOCALES
export const isSupportedLang = isTargetLocale

export const TRANSLATION_MODEL = 'gpt-4o-mini'

// 캐시된 번역이 현재 원문 기준인지. 원문 updatedAt 을 함께 저장해 두고 비교하므로
// 글 수정 경로가 몇 개든 무효화 코드를 따로 끼울 필요가 없다.
export function isFresh(
  cached: { sourceUpdatedAt: Date } | null,
  post: { updatedAt: Date },
) {
  return !!cached && cached.sourceUpdatedAt.getTime() === post.updatedAt.getTime()
}

export function translationPrompt(lang: Lang, withTitle: boolean) {
  const reply = withTitle
    ? '{"title": "<translated title>", "content": "<translated markdown>"}'
    : '{"content": "<translated markdown>"}'
  return `You translate Korean blog posts written in Markdown into ${SUPPORTED_LANGS[lang]}.
Rules:
- Translate only prose. Keep every Markdown structure exactly as-is: headings, lists, tables, blockquotes, links (URLs untouched), images, HTML tags, and mermaid blocks.
- Never translate or alter anything inside fenced code blocks or inline code.
- Keep proper nouns, product names, and technical terms in their conventional form for ${SUPPORTED_LANGS[lang]} readers.
- The input may be one part of a longer post. Translate exactly what is given, without adding, dropping or summarizing anything.
- Respond with JSON only: ${reply}`
}

// ── 마크다운 분할 ──

const FENCE = /^ {0,3}(`{3,}|~{3,})/

/** 줄바꿈을 줄 끝에 붙인 채로 나눈다. 이어 붙이면 원문과 같다. */
function splitLines(text: string): string[] {
  return text.match(/[^\n]*\n|[^\n]+/g) ?? []
}

/** 줄 단위로 훑어 펜스 코드 블록 안인지 추적한다. 각 줄 "시작 시점"의 상태를 돌려준다. */
function scanLines(text: string): { line: string; inFence: boolean }[] {
  const lines = splitLines(text)
  const out: { line: string; inFence: boolean }[] = []
  let open: string | null = null
  for (const line of lines) {
    out.push({ line, inFence: open !== null })
    const m = FENCE.exec(line)
    if (m) {
      if (open === null) open = m[1]
      else if (m[1][0] === open[0] && m[1].length >= open.length && line.trim() === m[1]) open = null
    }
  }
  return out
}

/** 빈 줄(펜스 밖) 뒤에 새 블록이 시작되는 지점에서 나눈다. 빈 줄은 앞 블록 끝에 남는다. */
function splitBlocks(text: string): string[] {
  const blocks: string[] = []
  let current = ''
  let prevBlank = false
  for (const { line, inFence } of scanLines(text)) {
    const blank = line.trim() === ''
    if (prevBlank && !blank && !inFence && current !== '') {
      blocks.push(current)
      current = ''
    }
    current += line
    prevBlank = blank && !inFence
  }
  if (current !== '') blocks.push(current)
  return blocks
}

/** 한 블록이 한도를 넘으면 줄 경계에서 더 쪼갠다. 펜스 코드 블록은 한도를 넘어도 통째로 둔다. */
function splitOversizedBlock(block: string, maxChars: number): string[] {
  if (block.length <= maxChars) return [block]
  const parts: string[] = []
  let current = ''
  let fenceOpen = false
  for (const { line, inFence } of scanLines(block)) {
    fenceOpen = inFence
    if (current !== '' && current.length + line.length > maxChars && !fenceOpen) {
      parts.push(current)
      current = ''
    }
    current += line
  }
  if (current !== '') parts.push(current)
  return parts
}

/**
 * 마크다운을 maxChars 안팎의 조각으로 나눈다. 조각을 이어 붙이면 항상 원문과 같다.
 * 경계는 블록 사이에만 있고, 펜스 코드 블록 한가운데서는 절대 자르지 않는다.
 */
export function chunkMarkdown(content: string, maxChars = 6000): string[] {
  const blocks = splitBlocks(content).flatMap((b) => splitOversizedBlock(b, maxChars))
  const chunks: string[] = []
  let current = ''
  for (const block of blocks) {
    if (current !== '' && current.length + block.length > maxChars) {
      chunks.push(current)
      current = ''
    }
    current += block
  }
  if (current !== '') chunks.push(current)
  return chunks.length > 0 ? chunks : ['']
}

/** 조각이 펜스 코드 블록뿐이면(번역할 문장이 없으면) true. */
function isCodeOnly(chunk: string): boolean {
  const lines = scanLines(chunk)
  const hasProse = lines.some(({ line, inFence }) => !inFence && !FENCE.test(line) && line.trim() !== '')
  return !hasProse && lines.some(({ line }) => FENCE.test(line))
}

/** 펜스 코드 블록을 여는 줄부터 닫는 줄까지 통째로 뽑는다. 닫히지 않은 펜스는 끝까지. */
function fencedBlocks(text: string): string[] {
  const blocks: string[] = []
  let open: string | null = null
  let current = ''
  for (const line of splitLines(text)) {
    const m = FENCE.exec(line)
    if (open === null) {
      if (m) {
        open = m[1]
        current = line
      }
      continue
    }
    current += line
    if (m && m[1][0] === open[0] && m[1].length >= open.length && line.trim() === m[1]) {
      blocks.push(current)
      current = ''
      open = null
    }
  }
  if (open !== null) blocks.push(current)
  return blocks
}

/**
 * 번역문의 코드 블록을 원문의 것으로 되돌린다. 모델이 코드를 건드렸어도 결과는 원문과 바이트 단위로 같다.
 * 블록 개수가 다르면 짝을 맞출 수 없으므로 null(= 이 조각은 실패).
 */
export function restoreCodeBlocks(original: string, translated: string): string | null {
  const before = fencedBlocks(original)
  const after = fencedBlocks(translated)
  if (before.length !== after.length) return null
  let result = ''
  let cursor = 0
  for (let i = 0; i < before.length; i++) {
    const at = translated.indexOf(after[i], cursor)
    result += translated.slice(cursor, at) + before[i]
    cursor = at + after[i].length
  }
  return result + translated.slice(cursor)
}

// ── 조각별 번역 ──

export interface ChunkInput {
  /** 첫 조각에만 글 제목이 실린다 */
  title: string | null
  text: string
}
export interface ChunkOutput {
  title: string | null
  text: string
}
export type TranslateChunk = (input: ChunkInput) => Promise<ChunkOutput>

export type TranslateResult =
  | { ok: true; title: string; content: string }
  | { ok: false; reason: string }

// 공백뿐인 조각은 앞쪽(lead)에만 몰아서 두 번 세지 않는다
const edgeSpace = (s: string) => ({ lead: /^\s*/.exec(s)![0], trail: s.trim() === '' ? '' : /\s*$/.exec(s)![0] })

/**
 * 제목과 본문을 번역한다. 어느 조각이든 실패하거나 빈 결과를 주면 아무것도 돌려주지 않는다(부분 번역 금지).
 * 코드 블록만 있는 조각은 모델에 보내지 않는다. 제목은 항상 첫 조각과 함께 간다.
 */
export async function translateMarkdown(
  post: { title: string; content: string },
  translateChunk: TranslateChunk,
  maxChars = 6000,
): Promise<TranslateResult> {
  const chunks = chunkMarkdown(post.content, maxChars)
  const out: string[] = []
  let title = ''

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]
    const first = i === 0
    if (!first && (chunk.trim() === '' || isCodeOnly(chunk))) {
      out.push(chunk)
      continue
    }
    const { lead, trail } = edgeSpace(chunk)
    let result: ChunkOutput
    try {
      result = await translateChunk({ title: first ? post.title : null, text: chunk.trim() })
    } catch (error) {
      return { ok: false, reason: `chunk ${i + 1}/${chunks.length} failed: ${error instanceof Error ? error.message : String(error)}` }
    }
    const text = result.text.trim()
    if (text === '' && chunk.trim() !== '') return { ok: false, reason: `chunk ${i + 1}/${chunks.length} came back empty` }
    const restored = restoreCodeBlocks(chunk.trim(), text)
    if (restored === null) return { ok: false, reason: `chunk ${i + 1}/${chunks.length} changed the number of code blocks` }
    out.push(lead + restored + trail)
    if (first) {
      title = (result.title ?? '').trim()
      if (title === '') return { ok: false, reason: 'title came back empty' }
    }
  }

  return { ok: true, title, content: out.join('') }
}
