'use client'

import { useEffect, useState } from 'react'
import type { GridCell } from './types'
import { useT } from '@/lib/i18n/client'
import type { T } from '@/lib/i18n/t'

interface HeatmapTooltipProps {
  cell: GridCell | null
  rect: DOMRect | null
}

function formatTooltip(t: T, cell: GridCell): string {
  if (!cell.date) return ''
  if (cell.count === 0) return t('heatmap.tipNone', { date: cell.date })
  return t('heatmap.tipCount', { date: cell.date, count: cell.count })
}

export default function HeatmapTooltip({ cell, rect }: HeatmapTooltipProps) {
  const t = useT()
  // SSR 안전: position 계산은 마운트 후에만
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (!mounted || !cell || !rect || !cell.date || cell.isFuture) return null

  const top = rect.top - 8 // 셀 위로 8px 여유 (translate -100% 이후 셀과의 간격)
  const left = rect.left + rect.width / 2

  return (
    <div
      role="tooltip"
      aria-live="polite"
      className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full whitespace-nowrap bg-popover px-2 py-1 text-xs text-popover-foreground border border-border"
      style={{ top, left }}
    >
      {formatTooltip(t, cell)}
    </div>
  )
}
