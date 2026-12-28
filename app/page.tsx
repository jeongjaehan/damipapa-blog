import type { Metadata } from 'next'
import LocaleLink from '@/components/common/LocaleLink'
import HomeTabs from '@/components/layout/HomeTabs'
import { getPublicPostList } from '@/lib/posts'
import { getT } from '@/lib/i18n/server'
import { formatDay } from '@/lib/i18n/format'
import { pageAlternates } from '@/lib/i18n/alternates'

// 언어를 요청 헤더(x-locale)에서 읽으므로 어차피 요청마다 그려진다. 새 글이 바로 보이도록 캐시를 명시적으로 끈다.
export const dynamic = 'force-dynamic'

// 홈은 네 언어 모두 있으므로 hreflang 에 전부 넣는다. 제목·설명은 layout 이 언어에 맞춰 준다.
export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getT()
  return { alternates: pageAlternates('/', locale) }
}

export default async function Home({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  const [{ locale, t }, { tag }] = await Promise.all([getT(), searchParams])
  const posts = await getPublicPostList(locale, tag || undefined)

  return (
    <>
      {tag && (
        <p className="mb-4 text-sm text-muted-foreground">
          {t('home.tagFilterTitle')} #{tag} · <LocaleLink href="/">{t('common.backHome')}</LocaleLink>
        </p>
      )}
      <HomeTabs active="posts" />
      {posts.length === 0 ? (
        <p className="mt-6 text-muted-foreground">{t('home.noResults')}</p>
      ) : (
        <ul className="mt-6 space-y-[30px]">
          {posts.map((post) => (
            <li key={post.id}>
              <time dateTime={post.createdAt.toISOString()} className="block text-sm text-muted-foreground">
                {formatDay(locale, post.createdAt)}
              </time>
              <LocaleLink href={`/posts/${post.id}`} className="text-2xl">
                {post.title}
              </LocaleLink>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
