'use client'

import React, { useState } from 'react'
import { Career, CareerProfile } from '@/types'
import { useT } from '@/lib/i18n/client'
import type { T } from '@/lib/i18n/t'

interface CareerTimelineProps {
  profile: CareerProfile
  careers: Career[]
}

/* ── Helper functions ── */
function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}`
}

function formatPeriod(t: T, totalMonths: number): string {
  const years = Math.floor(totalMonths / 12)
  const months = totalMonths % 12
  if (years === 0 && months === 0) return t('career.lessThanMonth')
  if (years === 0) return t('career.months', { months })
  if (months === 0) return t('career.years', { years })
  return t('career.yearsMonths', { years, months })
}

function monthsBetween(startDate: string, endDate: string | null): number {
  const start = new Date(startDate)
  const end = endDate ? new Date(endDate) : new Date()
  return (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth())
}

function calculateWorkPeriod(t: T, startDate: string, endDate: string | null): string {
  return formatPeriod(t, monthsBetween(startDate, endDate))
}

function calculateTotalExperience(t: T, careers: Career[]): string {
  return formatPeriod(t, careers.reduce((sum, c) => sum + monthsBetween(c.startDate, c.endDate), 0))
}

/* ── Expandable Career Card ── */
function CareerCard({ career, index, viewMode }: {
  career: Career
  index: number
  viewMode: 'resume' | 'story'
}) {
  const t = useT()
  const [expanded, setExpanded] = useState(index === 0)
  const isCurrent = career.endDate === null

  const description = viewMode === 'resume'
    ? (career.summaryDescription || career.description)
    : (career.narrativeDescription || career.description)

  return (
    <section className={index > 0 ? 'border-t border-border pt-4' : ''}>
      <button
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="w-full text-left"
      >
        <h3 className="text-lg font-bold text-foreground">
          {career.title}
          {isCurrent && <span className="ml-2 text-sm font-normal text-muted-foreground">{t('career.current')}</span>}
          <span aria-hidden="true" className="ml-2 text-sm font-normal text-muted-foreground">{expanded ? '−' : '+'}</span>
        </h3>
        <p className="text-sm text-muted-foreground">
          {career.subtitle} · {formatDate(career.startDate)} ~ {isCurrent ? t('career.present') : formatDate(career.endDate!)}
          {' '}({calculateWorkPeriod(t, career.startDate, career.endDate)})
        </p>
      </button>

      {expanded && description && (
        <div className="mt-3 text-sm leading-relaxed text-foreground whitespace-pre-wrap break-words">
          {description}
        </div>
      )}
    </section>
  )
}

/* ═════════ MAIN COMPONENT ═════════ */
export default function CareerTimeline({ profile, careers }: CareerTimelineProps) {
  const t = useT()
  const [viewMode, setViewMode] = useState<'resume' | 'story'>('resume')

  return (
    <div className="space-y-8">

      {/* ═══ PROFILE SECTION ═══ */}
      <section className="border border-border p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-3">
          {profile.avatar && (
            <img
              src={profile.avatar}
              alt={profile.name}
              className="w-16 h-16 sm:w-20 sm:h-20 border border-border object-cover flex-shrink-0"
            />
          )}
          <div>
            <h2 className="text-2xl font-bold text-foreground">
              {profile.name}
            </h2>
            <p className="text-base text-muted-foreground">
              {profile.bio} · {t('career.experience', { period: calculateTotalExperience(t, careers) })}
            </p>
          </div>
        </div>

        {/* Contact links */}
        <div className="flex flex-wrap gap-4 mt-4 text-sm">
          <a
            href={`mailto:${profile.email}`}
            className="text-link hover:underline"
          >
            {t('career.email')}
          </a>
          <a
            href={profile.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link hover:underline"
          >
            LinkedIn
          </a>
          {profile.facebook && (
            <a
              href={profile.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link hover:underline"
            >
              Facebook
            </a>
          )}
        </div>
      </section>

      {/* ═══ VIEW MODE TOGGLE ═══ */}
      <section>
        <div className="flex items-center gap-2 text-sm">
          <button
            onClick={() => setViewMode('resume')}
            className={viewMode === 'resume' ? 'font-bold text-foreground' : 'text-link hover:underline'}
          >
            {t('career.resume')}
          </button>
          <span className="text-muted-foreground">|</span>
          <button
            onClick={() => setViewMode('story')}
            className={viewMode === 'story' ? 'font-bold text-foreground' : 'text-link hover:underline'}
          >
            {t('career.story')}
          </button>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          {viewMode === 'resume' ? t('career.resumeHint') : t('career.storyHint')}
        </p>
      </section>

      {/* ═══ CAREER CARDS ═══ */}
      <section className="space-y-4">
        {careers.map((career, index) => (
          <CareerCard
            key={career.id}
            career={career}
            index={index}
            viewMode={viewMode}
          />
        ))}
      </section>
    </div>
  )
}
