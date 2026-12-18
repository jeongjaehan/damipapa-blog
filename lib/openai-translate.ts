// 번역용 OpenAI 호출 한 곳. 글·프로필 번역이 함께 쓴다. 방문자 요청 경로에서는 부르지 않는다.
import OpenAI from 'openai'
import { TRANSLATION_MODEL } from '@/lib/translate'

let calls = 0
/** 이 프로세스에서 지금까지 보낸 OpenAI 호출 수. 스크립트가 끝에 출력한다. */
export const getOpenAiCallCount = () => calls

let client: OpenAI | null = null

/** system 지시와 JSON 입력을 보내고, JSON 객체 응답을 돌려준다. 잘렸거나 JSON 이 아니면 throw. */
export async function translateJson(system: string, input: unknown): Promise<Record<string, unknown>> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set')
  client ??= new OpenAI({ apiKey })

  calls++
  const completion = await client.chat.completions.create({
    model: TRANSLATION_MODEL,
    temperature: 0.2,
    max_tokens: 16000,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: JSON.stringify(input) },
    ],
  })
  const choice = completion.choices[0]
  if (choice?.finish_reason === 'length') throw new Error('output was cut off at the token limit')
  const parsed = choice?.message?.content ? JSON.parse(choice.message.content) : null
  if (typeof parsed !== 'object' || parsed === null) throw new Error('response was not a JSON object')
  return parsed
}
