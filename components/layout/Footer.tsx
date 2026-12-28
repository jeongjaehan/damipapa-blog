import { getT } from '@/lib/i18n/server'
import LanguageSwitcher from './LanguageSwitcher'

export default async function Footer() {
  const { t } = await getT()
  return (
    <footer className="mx-auto mt-auto flex w-full max-w-content flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pb-8 pt-10 text-sm text-muted-foreground">
      {/* 피드는 언어와 무관한 경로라 next/link 대신 일반 링크 */}
      <a href="/rss.xml" className="text-muted-foreground visited:text-muted-foreground hover:text-foreground">
        {t('footer.rss')}
      </a>
      <LanguageSwitcher />
    </footer>
  )
}
