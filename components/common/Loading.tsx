'use client'

import { useT } from '@/lib/i18n/client'

export default function Loading() {
  const t = useT()
  return (
    <p className="py-8 text-center text-sm text-muted-foreground">{t('common.loading')}</p>
  )
}
