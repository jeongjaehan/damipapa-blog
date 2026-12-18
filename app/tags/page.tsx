'use client'

import { useEffect, useMemo, useState } from 'react'
import { getPosts } from '@/services/api'
import TagCloud from '@/components/tags/TagCloud'
import { buildTagMetrics } from '@/lib/tags/metrics'
import type { TagMetric } from '@/lib/tags/metrics'
import Loading from '@/components/common/Loading'
import { useT } from '@/lib/i18n/client'

export default function TagsPage() {
  const t = useT()
  const [tags, setTags] = useState<TagMetric[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadTags = async () => {
      try {
        // 모든 포스트 가져오기 (충분한 size로)
        const data = await getPosts(0, 10000)
        const posts = data.content

        const metrics = buildTagMetrics(posts)

        setTags(metrics)
      } catch (error) {
        console.error('태그 로딩 실패:', error)
      } finally {
        setLoading(false)
      }
    }

    loadTags()
  }, [])

  const topTags = useMemo(() => tags.slice(0, 5), [tags])
  const totalUsage = useMemo(
    () => tags.reduce((sum, tag) => sum + tag.count, 0),
    [tags]
  )
  const highlightTag = topTags[0]

  if (loading) {
    return <Loading />
  }

  if (!tags.length) {
    return (
      <div className="max-w-4xl mx-auto text-center space-y-6">
        <h1 className="text-2xl font-bold text-foreground">{t('tags.title')}</h1>
        <p className="text-muted-foreground">{t('tags.empty')}</p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      <div className="text-center space-y-4">
        <h1 className="text-2xl font-bold text-foreground">{t('tags.title')}</h1>
        <p className="text-muted-foreground">
          {t('tags.intro')}
        </p>
      </div>

      <TagCloud tags={tags} />

      <div className="grid gap-6">
        <section className="border-t border-border pt-6">
          <h2 className="text-lg font-semibold text-foreground">{t('tags.top5')}</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            {topTags.map((tag, index) => (
              <li key={tag.name} className="flex items-center justify-between">
                <span className="font-medium text-foreground">
                  {index + 1}. #{tag.name}
                </span>
                <span>
                  {t('tags.timesPercent', { count: tag.count, ratio: tag.ratio.toFixed(1) })}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-border pt-6">
          <h2 className="text-lg font-semibold text-foreground">{t('tags.insights')}</h2>
          <dl className="mt-4 space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">{t('tags.distinct')}</dt>
              <dd className="font-semibold text-foreground">{t('tags.distinctValue', { count: tags.length })}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">{t('tags.totalUsage')}</dt>
              <dd className="font-semibold text-foreground">{t('tags.totalUsageValue', { count: totalUsage })}</dd>
            </div>
            {highlightTag && (
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">{t('tags.mostMentioned')}</dt>
                <dd className="font-semibold text-foreground">
                  #{highlightTag.name}
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section className="border-t border-border pt-6">
          <h2 className="text-lg font-semibold text-foreground">{t('tags.tipsTitle')}</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li>{t('tags.tip1')}</li>
            <li>{t('tags.tip2')}</li>
            <li>{t('tags.tip3')}</li>
          </ul>
        </section>
      </div>
    </div>
  )
}
