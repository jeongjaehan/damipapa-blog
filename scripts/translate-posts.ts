// 공개 글 가운데 최신 번역이 없는 것을 en/ja/zh 로 번역해 채운다.
// 실행: npx tsx scripts/translate-posts.ts [--limit N] [--dry-run]
//   --limit N   번역할 일이 있는 글을 최대 N 편까지만 처리
//   --dry-run   OpenAI 를 부르지 않고, 할 일만 글·언어별로 한 줄씩 출력
// 출력은 글×언어마다 한 줄: `post <id> <lang> <fresh|would-translate|translated|failed|discarded>`
import { loadEnvConfig } from '@next/env'

function parseArgs(argv: string[]) {
  const limitAt = argv.indexOf('--limit')
  const limit = limitAt >= 0 ? Number(argv[limitAt + 1]) : Infinity
  if (limitAt >= 0 && !(Number.isInteger(limit) && limit > 0)) throw new Error('--limit needs a positive integer')
  return { limit, dryRun: argv.includes('--dry-run') }
}

async function main() {
  const { limit, dryRun } = parseArgs(process.argv.slice(2))
  loadEnvConfig(process.cwd())
  process.env.PRISMA_QUIET = '1'

  // 환경변수를 읽은 뒤에 불러와야 하므로 동적 import
  const { prisma } = await import('../lib/db')
  const { publicPostWhere } = await import('../lib/post-filter')
  const { LANGS, isFresh } = await import('../lib/translate')
  const { translatePost, getOpenAiCallCount } = await import('../lib/translate-post')

  // 비공개 글과 비공개 카테고리 글은 여기서부터 목록에 없다
  const posts = await prisma.post.findMany({
    where: await publicPostWhere(),
    select: { id: true, updatedAt: true, translations: { select: { lang: true, sourceUpdatedAt: true } } },
    orderBy: { createdAt: 'desc' },
  })

  let handled = 0
  for (const post of posts) {
    const stale = LANGS.filter((lang) => !isFresh(post.translations.find((t) => t.lang === lang) ?? null, post))
    if (stale.length === 0) {
      for (const lang of LANGS) console.log(`post ${post.id} ${lang} fresh`)
      continue
    }
    if (handled >= limit) break
    handled++

    if (dryRun) {
      for (const lang of LANGS) console.log(`post ${post.id} ${lang} ${stale.includes(lang) ? 'would-translate' : 'fresh'}`)
      continue
    }
    const results = (await translatePost(post.id)) ?? []
    for (const r of results) console.log(`post ${post.id} ${r.lang} ${r.status}${'reason' in r ? ` (${r.reason})` : ''}`)
  }

  console.log(`done: ${handled} post(s) needed work${dryRun ? ' (dry run)' : ''}, OpenAI calls: ${dryRun ? 0 : getOpenAiCallCount()}`)
  await prisma.$disconnect()
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
