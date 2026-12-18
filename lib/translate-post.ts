// 글 번역의 서버 전용 부분: OpenAI 호출과 DB 저장. 방문자 요청 경로에서는 부르지 않는다.
// 호출처는 (1) 관리자가 글을 저장한 직후, (2) scripts/translate-posts.ts, (3) 관리자 전용 재번역 API 뿐이다.
import OpenAI from 'openai'
import { prisma } from '@/lib/db'
import { publicPostWhere } from '@/lib/post-filter'
import {
  LANGS,
  TRANSLATION_MODEL,
  isFresh,
  translateMarkdown,
  translationPrompt,
  type ChunkInput,
  type ChunkOutput,
  type Lang,
  type TranslateChunk,
} from '@/lib/translate'

let openAiCalls = 0
/** 이 프로세스에서 지금까지 보낸 OpenAI 호출 수. 스크립트가 끝에 출력한다. */
export const getOpenAiCallCount = () => openAiCalls

function openAiTranslator(lang: Lang): TranslateChunk {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set')
  const openai = new OpenAI({ apiKey })

  return async ({ title, text }: ChunkInput): Promise<ChunkOutput> => {
    openAiCalls++
    const completion = await openai.chat.completions.create({
      model: TRANSLATION_MODEL,
      temperature: 0.2,
      max_tokens: 16000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: translationPrompt(lang, title !== null) },
        { role: 'user', content: JSON.stringify(title !== null ? { title, content: text } : { content: text }) },
      ],
    })
    const choice = completion.choices[0]
    if (choice?.finish_reason === 'length') throw new Error('output was cut off at the token limit')
    const parsed = choice?.message?.content ? JSON.parse(choice.message.content) : null
    if (typeof parsed?.content !== 'string') throw new Error('response had no content')
    return { title: typeof parsed.title === 'string' ? parsed.title : null, text: parsed.content }
  }
}

export type PostTranslationStatus =
  | { lang: Lang; status: 'translated' }
  | { lang: Lang; status: 'fresh' }
  | { lang: Lang; status: 'failed'; reason: string }
  | { lang: Lang; status: 'discarded'; reason: string }

export interface TranslatePostOptions {
  langs?: readonly Lang[]
  /** 이미 최신인 번역도 다시 만든다(관리자 재번역) */
  force?: boolean
  /** 테스트용 주입 */
  translatorFor?: (lang: Lang) => TranslateChunk
}

/** 글이 공개 글이면 그 글의 현재 상태(번역 입력)를 돌려준다. 비공개 글·없는 글은 null. */
export async function loadTranslatablePost(postId: number) {
  return prisma.post.findFirst({
    where: { id: postId, ...(await publicPostWhere()) },
    select: { id: true, title: true, content: true, updatedAt: true },
  })
}

/**
 * 공개 글 하나를 en/ja/zh 로 번역해 저장한다. 이미 최신인 언어는 건너뛴다.
 * 비공개 글은 OpenAI 로 보내지 않고 null 을 돌려준다.
 * 한 언어라도 조각이 실패하면 그 언어는 저장하지 않는다.
 */
export async function translatePost(
  postId: number,
  { langs = LANGS, force = false, translatorFor = openAiTranslator }: TranslatePostOptions = {},
): Promise<PostTranslationStatus[] | null> {
  const post = await loadTranslatablePost(postId)
  if (!post) return null

  const existing = await prisma.postTranslation.findMany({ where: { postId } })

  return Promise.all(
    langs.map(async (lang): Promise<PostTranslationStatus> => {
      if (!force && isFresh(existing.find((t) => t.lang === lang) ?? null, post)) return { lang, status: 'fresh' }

      let translator: TranslateChunk
      try {
        translator = translatorFor(lang)
      } catch (error) {
        return { lang, status: 'failed', reason: error instanceof Error ? error.message : String(error) }
      }
      const result = await translateMarkdown(post, translator)
      if (!result.ok) return { lang, status: 'failed', reason: result.reason }

      // 번역하는 동안 글이 수정됐거나 비공개로 바뀌었으면 저장하지 않는다(바뀐 쪽의 번역이 따로 돈다).
      const current = await loadTranslatablePost(postId)
      if (!current || current.updatedAt.getTime() !== post.updatedAt.getTime()) {
        return { lang, status: 'discarded', reason: 'post changed or became private during translation' }
      }

      const data = { title: result.title, content: result.content, sourceUpdatedAt: post.updatedAt }
      await prisma.postTranslation.upsert({
        where: { postId_lang: { postId, lang } },
        create: { postId, lang, ...data },
        update: data,
      })
      return { lang, status: 'translated' }
    }),
  )
}

/** 글 저장 직후 호출한다. 기다리지 않고, 실패해도 저장 응답에 영향을 주지 않는다. */
export function translatePostInBackground(postId: number): void {
  translatePost(postId)
    .then((results) => {
      for (const r of results ?? []) {
        if (r.status === 'failed' || r.status === 'discarded') console.error(`[translate] post ${postId} ${r.lang}: ${r.status} (${r.reason})`)
      }
    })
    .catch((error) => console.error(`[translate] post ${postId}:`, error))
}
