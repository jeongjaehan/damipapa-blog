// 실행: npx tsx scripts/translate.test.ts
import assert from 'node:assert/strict'
import { isSupportedLang, isFresh } from '../lib/translate'
import { localePath, stripLocale, localeFromPathname, switchLocalePath } from '../lib/i18n/config'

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

console.log('ok')
