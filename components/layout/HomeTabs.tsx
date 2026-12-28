import LocaleLink from '@/components/common/LocaleLink'
import { getT } from '@/lib/i18n/server'

const TABS = [
  { key: 'posts', href: '/', label: 'home.posts' },
  { key: 'inspirations', href: '/inspirations', label: 'nav.inspirations' },
] as const

// 글·영감 탭. 탭마다 주소가 있어서(/ 와 /inspirations) 누르면 본문만 바뀌고, 링크 공유와 검색 노출은 그대로다.
export default async function HomeTabs({ active }: { active: (typeof TABS)[number]['key'] }) {
  const { t } = await getT()
  return (
    <nav className="flex items-baseline gap-5 text-[28px] leading-tight">
      {TABS.map((tab) =>
        tab.key === active ? (
          <h1 key={tab.key} aria-current="page">{t(tab.label)}</h1>
        ) : (
          <LocaleLink key={tab.key} href={tab.href} className="text-muted-foreground visited:text-muted-foreground">
            {t(tab.label)}
          </LocaleLink>
        ),
      )}
    </nav>
  )
}
