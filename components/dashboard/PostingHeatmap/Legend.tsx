'use client'

import { useT } from '@/lib/i18n/client'

const LEVEL_BG: Record<number, string> = {
  0: 'bg-[hsl(var(--heatmap-l0))]',
  1: 'bg-[hsl(var(--heatmap-l1))]',
  2: 'bg-[hsl(var(--heatmap-l2))]',
  3: 'bg-[hsl(var(--heatmap-l3))]',
  4: 'bg-[hsl(var(--heatmap-l4))]',
}

const LEVEL_HINT = {
  0: 'heatmap.level0',
  1: 'heatmap.level1',
  2: 'heatmap.level2',
  3: 'heatmap.level3',
  4: 'heatmap.level4',
} as const

export default function Legend({ className = '' }: { className?: string }) {
  const t = useT()
  return (
    <div
      className={`flex items-center gap-1 text-[11px] text-muted-foreground ${className}`}
      aria-label={t('heatmap.legendAria')}
    >
      <span>{t('heatmap.less')}</span>
      {[0, 1, 2, 3, 4].map((level) => (
        <span
          key={level}
          aria-label={t('heatmap.levelAria', { hint: t(LEVEL_HINT[level as 0 | 1 | 2 | 3 | 4]) })}
          title={t(LEVEL_HINT[level as 0 | 1 | 2 | 3 | 4])}
          className={`h-[11px] w-[11px] ${LEVEL_BG[level]}`}
        />
      ))}
      <span>{t('heatmap.more')}</span>
    </div>
  )
}
