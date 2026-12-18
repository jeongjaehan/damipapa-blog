import LocaleLink from '@/components/common/LocaleLink'
import { getT } from '@/lib/i18n/server'

export default async function Footer() {
  const { t } = await getT()
  const link = 'text-muted-foreground visited:text-muted-foreground hover:text-link'
  return (
    <footer className="mt-auto w-full border-t border-border">
      <div className="mx-auto w-full max-w-content px-4 py-6 text-sm text-muted-foreground">
        <p>
          <LocaleLink href="/" className={link}>{t('nav.home')}</LocaleLink>
          <span aria-hidden="true" className="mx-2 text-border">|</span>
          <LocaleLink href="/search" className={link}>{t('nav.search')}</LocaleLink>
          <span aria-hidden="true" className="mx-2 text-border">|</span>
          <LocaleLink href="/tags" className={link}>{t('nav.tags')}</LocaleLink>
        </p>
        <p className="mt-2">
          &copy; 2025 {t('site.title')}
        </p>
      </div>
    </footer>
  )
}
