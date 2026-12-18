// 실행: npx tsx scripts/translate.test.ts
import assert from 'node:assert/strict'
import { isSupportedLang, isFresh, chunkMarkdown, translateMarkdown, restoreCodeBlocks, LANGS, type TranslateChunk } from '../lib/translate'
import { localePath, stripLocale, localeFromPathname, switchLocalePath } from '../lib/i18n/config'
import { languageAlternates } from '../lib/i18n/alternates'
import { collectCareerTexts, applyCareerTexts, allKeysTranslated } from '../lib/translate-career'
import { hashCareerSource } from '../lib/career'

assert.equal(isSupportedLang('en'), true)
assert.equal(isSupportedLang('zh'), true)
assert.equal(isSupportedLang('ko'), false)   // 원문 언어는 번역 대상 아님
assert.equal(isSupportedLang('EN'), false)   // 대소문자 정규화는 클라이언트 책임
assert.equal(isSupportedLang(null), false)

const t = new Date('2026-09-01T00:00:00Z')
assert.equal(isFresh({ sourceUpdatedAt: t }, { updatedAt: new Date(t) }), true)
assert.equal(isFresh({ sourceUpdatedAt: t }, { updatedAt: new Date('2026-09-02T00:00:00Z') }), false) // 원문 수정됨 → 재번역
assert.equal(isFresh(null, { updatedAt: t }), false) // 캐시 없음

// ── 언어 경로 규칙 ──
assert.equal(localeFromPathname('/'), 'ko')
assert.equal(localeFromPathname('/en'), 'en')
assert.equal(localeFromPathname('/en/'), 'en')
assert.equal(localeFromPathname('/ja/posts/1'), 'ja')
assert.equal(localeFromPathname('/zh?x=1'), 'zh')
assert.equal(localeFromPathname('/english-post'), 'ko')   // 접두사처럼 보여도 세그먼트가 다르면 아님
assert.equal(localeFromPathname('/posts/en'), 'ko')       // 맨 앞 세그먼트만 본다
assert.equal(localeFromPathname('/ko/career'), 'ko')

assert.equal(stripLocale('/en'), '/')
assert.equal(stripLocale('/en/'), '/')
assert.equal(stripLocale('/en/posts/1'), '/posts/1')
assert.equal(stripLocale('/en?tag=a'), '/?tag=a')
assert.equal(stripLocale('/english-post'), '/english-post')
assert.equal(stripLocale('/posts/1'), '/posts/1')

assert.equal(localePath('ko', '/posts/1'), '/posts/1')             // ko 는 접두사 없음
assert.equal(localePath('en', '/'), '/en')
assert.equal(localePath('en', '/posts/1'), '/en/posts/1')
assert.equal(localePath('ja', '/?tag=a'), '/ja?tag=a')
assert.equal(localePath('zh', '/search?q=%E4%B8%AD'), '/zh/search?q=%E4%B8%AD')
assert.equal(localePath('en', '/english-post'), '/en/english-post') // locale 로 오인하지 않음
assert.equal(localePath('en', '/en/posts/1'), '/en/posts/1')        // 중복 접두사 방지
assert.equal(localePath('ja', '/en/posts/1'), '/ja/posts/1')
for (const href of ['/admin', '/admin/posts/new', '/auth/login', '/api/files/a.png', '/uploads/a.png', '/rss.xml']) {
  assert.equal(localePath('en', href), href, href)                  // 언어와 무관한 경로
}
assert.equal(localePath('en', '/administrator'), '/en/administrator') // /admin 의 접두사 일치가 아님
for (const href of ['https://example.com/x', 'http://a.b', '//cdn.x/y', '#top', '?page=2', 'mailto:a@b.c']) {
  assert.equal(localePath('en', href), href, href)                  // 외부·해시·쿼리만 있는 링크
}
assert.equal(switchLocalePath('ja', '/en/posts/1?token=x'), '/ja/posts/1?token=x')
assert.equal(switchLocalePath('ko', '/en/posts/1'), '/posts/1')
assert.equal(switchLocalePath('en', '/admin'), '/admin')

// hreflang: x-default 는 항상 한국어, 번역이 없는 언어는 넣지 않는다
assert.deepEqual(languageAlternates('/posts/9'), {
  ko: '/posts/9', en: '/en/posts/9', ja: '/ja/posts/9', 'zh-Hans': '/zh/posts/9', 'x-default': '/posts/9',
})
assert.deepEqual(languageAlternates('/posts/9', ['ko', 'ja']), { ko: '/posts/9', ja: '/ja/posts/9', 'x-default': '/posts/9' })
assert.deepEqual(languageAlternates('/', ['ko', 'en']), { ko: '/', en: '/en', 'x-default': '/' })

async function main() {
  // ── 마크다운 분할·번역 ──
  const code = ['```ts', 'const a = 1', '', '# not a heading', '', 'const b = 2', '```'].join('\n')
  const doc = [
    '# 제목',
    '',
    '첫 문단입니다. '.repeat(10),
    '',
    code, // 안에 빈 줄이 있는 코드 블록
    '',
    '둘째 문단입니다. '.repeat(10),
    '',
    '~~~sh',
    'echo hi',
    '',
    'echo bye',
    '~~~',
    '',
    '- 목록 1',
    '- 목록 2',
    '',
    '마지막 문단\n',
  ].join('\n')

  const fenceLines = (chunk: string) => chunk.split('\n').filter((l) => /^(```|~~~)/.test(l)).length
  for (const max of [40, 80, 150, 400, 6000]) {
    const chunks = chunkMarkdown(doc, max)
    assert.equal(chunks.join(''), doc, `max=${max}: 이어 붙이면 원문`)
    for (const c of chunks) assert.equal(fenceLines(c) % 2, 0, `max=${max}: 코드 블록이 조각 경계에서 잘림\n${c}`)
  }
  assert.ok(chunkMarkdown(doc, 80).length > 3, '작은 한도에서는 여러 조각으로 나뉜다')
  assert.equal(chunkMarkdown('', 100).join(''), '')
  assert.equal(chunkMarkdown('한 줄').join(''), '한 줄')
  const crlf = '문단 하나\r\n\r\n```js\r\nx\r\n\r\ny\r\n```\r\n\r\n문단 둘'
  assert.equal(chunkMarkdown(crlf, 10).join(''), crlf)
  const hugeCode = ['```', ...Array(50).fill('line of code'), '```'].join('\n')
  const hugeChunks = chunkMarkdown(`앞\n\n${hugeCode}\n\n뒤`, 100)
  assert.ok(hugeChunks.some((c) => c.includes(hugeCode)), '한도보다 큰 코드 블록도 통째로 한 조각에 있다')

  // 항등 번역기(모델이 앞뒤 공백을 다듬는 것까지 흉내): 이어 붙인 결과가 원문과 같다
  const identity: TranslateChunk = async ({ title, text }) => ({ title, text: text.trim() })
  for (const max of [40, 150, 6000]) {
    const r = await translateMarkdown({ title: '제목', content: doc }, identity, max)
    assert.ok(r.ok)
    if (r.ok) {
      assert.equal(r.content, doc)
      assert.equal(r.title, '제목')
    }
  }

  // 제목은 첫 조각에만, 코드뿐인 조각은 모델로 보내지 않는다
  const seen: { title: string | null; text: string }[] = []
  const recording: TranslateChunk = async (input) => {
    seen.push(input)
    return { title: input.title && `T:${input.title}`, text: `X:${input.text}` }
  }
  const withCode = `서문\n\n${hugeCode}\n\n맺음`
  const rec = await translateMarkdown({ title: '제목', content: withCode }, recording, 30)
  assert.ok(rec.ok)
  assert.equal(seen[0].title, '제목')
  assert.ok(seen.slice(1).every((c) => c.title === null))
  assert.ok(seen.every((c) => c.text !== hugeCode), '코드뿐인 조각은 보내지 않는다')
  if (rec.ok) {
    assert.equal(rec.title, 'T:제목')
    assert.ok(rec.content.includes(hugeCode), '코드는 그대로')
  }

  // 조각 하나가 실패하면 결과가 없다(부분 번역 없음)
  let calls = 0
  const failsOnSecond: TranslateChunk = async (input) => {
    if (++calls === 2) throw new Error('boom')
    return { title: input.title, text: input.text }
  }
  const failed = await translateMarkdown({ title: 't', content: doc }, failsOnSecond, 80)
  assert.equal(failed.ok, false)
  assert.ok(!failed.ok && /boom/.test(failed.reason))
  assert.ok(calls >= 2)

  // 빈 결과도 실패
  const empties: TranslateChunk = async (input) => ({ title: input.title, text: '   ' })
  assert.equal((await translateMarkdown({ title: 't', content: doc }, empties, 80)).ok, false)
  const noTitle: TranslateChunk = async (input) => ({ title: '', text: input.text })
  assert.equal((await translateMarkdown({ title: 't', content: doc }, noTitle, 80)).ok, false)

  // 모델이 코드를 바꿔도 코드는 원문 그대로 복원되고, 코드 블록 개수가 달라지면 실패
  const mangles: TranslateChunk = async (input) => ({
    title: input.title,
    text: input.text.replace('const a = 1', 'const a = 999').replace('echo hi', 'print("hi")'),
  })
  const mangled = await translateMarkdown({ title: 't', content: doc }, mangles, 6000)
  assert.ok(mangled.ok && mangled.content === doc)
  const dropsCode: TranslateChunk = async (input) => ({ title: input.title, text: input.text.replace(code, '(생략)') })
  assert.equal((await translateMarkdown({ title: 't', content: doc }, dropsCode, 6000)).ok, false)
  assert.equal(restoreCodeBlocks('a\n```\nx\n```\nb', 'A\n```\ny\n```\nB'), 'A\n```\nx\n```\nB')
  assert.equal(restoreCodeBlocks('no code', '```\nx\n```'), null)

  // ── 프로필 번역: 자유 서술 필드만 ──
  const career = {
    profile: { name: '다미파파', bio: '생존형 엔지니어', email: 'a@b.c', linkedin: 'https://l.in/x', avatar: '' },
    careers: [
      { id: 'c1', startDate: '2017-01-01', endDate: null, title: '우아한형제들', subtitle: '백엔드', summaryDescription: '• 요약', narrativeDescription: '서술' },
      { id: 'c2', startDate: '2010-01-01', endDate: '2011-01-01', title: '핵쿠폰', subtitle: '창업' },
    ],
  }
  const texts = collectCareerTexts(career)
  assert.deepEqual(Object.keys(texts).sort(), ['career.c1.narrativeDescription', 'career.c1.subtitle', 'career.c1.summaryDescription', 'career.c2.subtitle', 'profile.bio'])
  const applied = applyCareerTexts(career, Object.fromEntries(Object.entries(texts).map(([k, v]) => [k, `EN:${v}`])))
  assert.equal(applied.profile.bio, 'EN:생존형 엔지니어')
  assert.equal(applied.careers[0].subtitle, 'EN:백엔드')
  assert.equal(applied.careers[0].narrativeDescription, 'EN:서술')
  // 이름·연락처·날짜·회사명은 그대로
  assert.equal(applied.profile.name, '다미파파')
  assert.equal(applied.profile.email, 'a@b.c')
  assert.equal(applied.careers[0].title, '우아한형제들')
  assert.equal(applied.careers[0].startDate, '2017-01-01')
  assert.equal(applied.careers[1].endDate, '2011-01-01')
  assert.equal(career.profile.bio, '생존형 엔지니어', '원본은 바뀌지 않는다')
  assert.equal(allKeysTranslated(texts, texts), true)
  assert.equal(allKeysTranslated(texts, { ...texts, 'profile.bio': '  ' }), false)
  assert.equal(allKeysTranslated(texts, { 'profile.bio': 'x' }), false)
  assert.notEqual(hashCareerSource('a'), hashCareerSource('b'))
  assert.equal(hashCareerSource('a'), hashCareerSource('a'))

  // 번역 대상 언어 목록은 LOCALES 에서 파생된다
  assert.deepEqual([...LANGS], ['en', 'ja', 'zh'])

  console.log('ok')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
