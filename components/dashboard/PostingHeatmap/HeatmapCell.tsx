'use client'

import { memo } from 'react'
import type { GridCell } from './types'
import { useLocale, useT } from '@/lib/i18n/client'
import { formatYmd } from '@/lib/i18n/format'
import type { Locale } from '@/lib/i18n/config'
import type { T } from '@/lib/i18n/t'

interface HeatmapCellProps {
  cell: GridCell
  onHover?: (cell: GridCell, target: HTMLElement | null) => void
  onLeave?: () => void
  onActivate?: (cell: GridCell, target: HTMLElement | null) => void
}

const LEVEL_BG: Record<number, string> = {
  0: 'bg-[hsl(var(--heatmap-l0))]',
  1: 'bg-[hsl(var(--heatmap-l1))]',
  2: 'bg-[hsl(var(--heatmap-l2))]',
  3: 'bg-[hsl(var(--heatmap-l3))]',
  4: 'bg-[hsl(var(--heatmap-l4))]',
}

function formatAriaLabel(t: T, locale: Locale, cell: GridCell): string {
  if (!cell.date) return ''
  const date = formatYmd(locale, cell.date)
  if (cell.isFuture) return t('heatmap.ariaFuture', { date })
  if (cell.count === 0) return t('heatmap.ariaNone', { date })
  return t('heatmap.ariaCount', { date, count: cell.count })
}

function HeatmapCellInner({ cell, onHover, onLeave, onActivate }: HeatmapCellProps) {
  const t = useT()
  const locale = useLocale()
  if (cell.isPadding) {
    return <div aria-hidden="true" className="h-[11px] w-[11px]" />
  }

  const hoverable = !cell.isFuture
  const clickable = hoverable && cell.count > 0
  const baseClass = 'h-[11px] w-[11px]'
  const futureClass = cell.isFuture ? 'opacity-30' : ''
  const cursorClass = clickable ? 'cursor-pointer' : 'cursor-default'
  const focusClass = hoverable
    ? 'hover:ring-1 hover:ring-foreground/40 focus-visible:ring-1 focus-visible:ring-foreground/60 focus-visible:outline-none'
    : ''

  return (
    <button
      type="button"
      tabIndex={hoverable ? 0 : -1}
      aria-label={formatAriaLabel(t, locale, cell)}
      data-date={cell.date ?? undefined}
      data-level={cell.level}
      className={`${baseClass} ${LEVEL_BG[cell.level]} ${futureClass} ${cursorClass} ${focusClass}`}
      onMouseEnter={(e) => hoverable && onHover?.(cell, e.currentTarget)}
      onMouseLeave={() => hoverable && onLeave?.()}
      onFocus={(e) => hoverable && onHover?.(cell, e.currentTarget)}
      onBlur={() => hoverable && onLeave?.()}
      onClick={(e) => clickable && onActivate?.(cell, e.currentTarget)}
      onKeyDown={(e) => {
        if (clickable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onActivate?.(cell, e.currentTarget)
        }
      }}
    />
  )
}

export default memo(HeatmapCellInner)
