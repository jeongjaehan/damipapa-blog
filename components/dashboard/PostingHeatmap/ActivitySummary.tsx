'use client'

import type { HeatmapResponse } from '@/types'
import { useLocale, useT } from '@/lib/i18n/client'
import { formatNumber } from '@/lib/i18n/format'

interface ActivitySummaryProps {
  data: HeatmapResponse
  isYearEmpty: boolean // 그 해만 0편 (블로그 전체가 비어있는 케이스는 상위에서 다른 UI로 처리)
}

export default function ActivitySummary({
  data,
  isYearEmpty,
}: ActivitySummaryProps) {
  const t = useT()
  const locale = useLocale()

  if (isYearEmpty) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('heatmap.yearEmpty', { year: data.year })}
      </p>
    )
  }

  return (
    <p className="text-sm text-muted-foreground">
      <span className="font-semibold text-foreground">
        {t('heatmap.summaryPosts', { year: data.year, count: formatNumber(locale, data.totalPosts) })}
      </span>
      <span aria-hidden="true" className="mx-1.5 text-border">·</span>
      {t('heatmap.summaryDays', { count: data.activeDays })}
      <span aria-hidden="true" className="mx-1.5 text-border">·</span>
      {t('heatmap.summaryStreak', { count: data.longestStreak })}
    </p>
  )
}
