// 실행: npx tsx scripts/inspiration.test.ts
import assert from 'node:assert/strict'
import { parseInspirationInput, parseTags, sourceLabel, summarize, youtubeId } from '../lib/inspiration'
import { isPublicAddress } from '../lib/inspiration-preview'

const base = { url: 'https://a.com/x', title: ' 좋은 글 ', line: ' 한 줄 ' }

const full = parseInspirationInput({
  ...base, note: '메모', source: ' 사이트 ', image: 'https://a.com/i.png', tags: [' AI ', '육아'],
})
assert.ok(full.ok)
if (full.ok) {
  assert.equal(full.data.title, '좋은 글')
  assert.equal(full.data.line, '한 줄')
  assert.equal(full.data.source, '사이트')
  assert.equal(full.data.image, 'https://a.com/i.png')
  assert.equal(full.data.tags, JSON.stringify(['AI', '육아']))
}
const min = parseInspirationInput(base)
assert.ok(min.ok)
if (min.ok) {
  assert.equal(min.data.note, '')
  assert.equal(min.data.source, 'a.com')
  assert.equal(min.data.image, null)
  assert.equal(min.data.tags, null)
}

assert.equal(parseInspirationInput({ ...base, url: 'javascript:alert(1)' }).ok, false)
assert.equal(parseInspirationInput({ ...base, image: 'javascript:alert(1)' }).ok, false)
assert.equal(parseInspirationInput({ url: 'https://a.com', title: 't' }).ok, false)
assert.equal(parseInspirationInput({ ...base, line: '  ' }).ok, false)

const capped = parseInspirationInput({ ...base, tags: ['a', 'a', 'b', 'c', 'd', 'e'] })
assert.ok(capped.ok && capped.data.tags === JSON.stringify(['a', 'b', 'c', 'd', 'e']))
assert.equal(parseInspirationInput({ ...base, tags: ['a', 'b', 'c', 'd', 'e', 'f'] }).ok, false)

const id = 'dQw4w9WgXcQ'
for (const u of [
  `https://www.youtube.com/watch?v=${id}`,
  `https://youtu.be/${id}`,
  `https://m.youtube.com/shorts/${id}`,
  `https://youtube.com/embed/${id}`,
]) assert.equal(youtubeId(u), id, u)
assert.equal(youtubeId('https://a.com/watch?v=' + id), null)

const now = new Date('2026-11-28T00:00:00Z')
const it = (createdAt: string, tags: string[], source: string, kind: '영상' | '글') => ({ createdAt, tags, source, kind })
const s = summarize(
  [
    it('2026-11-20T00:00:00Z', ['AI', '육아'], 'x', '영상'),
    it('2026-11-01T00:00:00Z', ['AI'], 'x', '글'),
    it('2026-01-01T00:00:00Z', ['오래됨'], 'old', '글'),
  ],
  now
)
assert.deepEqual(s, { total: 2, tags: [['AI', 2], ['육아', 1]], sources: [['x', 2]], video: 1, text: 1 })

assert.deepEqual(parseTags('["a"]'), ['a'])
assert.deepEqual(parseTags('{oops'), [])
assert.equal(sourceLabel('https://www.youtube.com/watch?v=x'), 'youtube.com')

for (const ip of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '192.168.0.1', '172.20.0.1', '::1', 'fe80::1', '::ffff:127.0.0.1'])
  assert.equal(isPublicAddress(ip), false, ip)
for (const ip of ['::127.0.0.1', '64:ff9b::7f00:1', '2002:7f00:1::1', '::ffff:a9fe:a9fe'])
  assert.equal(isPublicAddress(ip), false, ip)
assert.equal(isPublicAddress('8.8.8.8'), true)
assert.equal(isPublicAddress('2606:4700:4700::1111'), true)
console.log('ok')
