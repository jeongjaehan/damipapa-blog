'use client'

import React, { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { getCareerData } from '@/services/api'
import { CareerData } from '@/types'
import CareerTimeline from '@/components/career/CareerTimeline'
import { Button } from '@/components/ui/button'
import Loading from '@/components/common/Loading'
import Link from 'next/link'
import { useLocale, useT } from '@/lib/i18n/client'

export default function CareerPage() {
  const { isAdmin } = useAuth()
  const t = useT()
  const locale = useLocale()
  const [data, setData] = useState<CareerData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        const careerData = await getCareerData(locale)
        setData(careerData)
      } catch (error) {
        console.error('경력 로딩 실패:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [locale])

  if (loading) {
    return <Loading />
  }

  if (!data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="border border-border p-6 text-center text-muted-foreground">
          <p>{t('career.loadFail')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10">
      <h1 className="text-2xl font-bold">{t('career.title')}</h1>

      {/* Admin button */}
      {isAdmin && (
        <div className="flex justify-end mb-4">
          <Link href="/admin/career">
            <Button variant="outline" size="sm" className="gap-2">
              관리
            </Button>
          </Link>
        </div>
      )}

      {data.careers.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>{t('career.empty')}</p>
        </div>
      ) : (
        <div id="career-content">
          <CareerTimeline profile={data.profile} careers={data.careers} />
        </div>
      )}
    </div>
  )
}
