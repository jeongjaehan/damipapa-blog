import { getProjectsList } from '@/utils/projects'
import ProjectGrid from '@/components/projects/ProjectGrid'
import { Card } from '@/components/ui/card'
import { Metadata } from 'next'
import { getT } from '@/lib/i18n/server'
import { OG_LOCALE } from '@/lib/i18n/config'

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getT()
  return {
    title: t('proj.title'), // 사이트 이름은 layout의 title.template이 붙인다
    description: t('proj.intro'),
    keywords: t('proj.keywords'),
    openGraph: {
      title: t('proj.ogTitle'),
      description: t('proj.intro'),
      type: 'website',
      locale: OG_LOCALE[locale],
      url: 'https://damipapa.com/projects',
    },
  }
}

export default async function ProjectsPage() {
  const [projects, { t }] = await Promise.all([getProjectsList(), getT()])

  return (
    <div className="px-4 py-8">
      <h1 className="text-2xl font-bold">{t('proj.title')}</h1>

      {/* 인트로 문구 */}
      <div className="text-center mb-12">
        <p className="text-xl sm:text-2xl text-muted-foreground font-medium italic max-w-3xl mx-auto leading-relaxed">
          {t('proj.intro')}
        </p>
      </div>

      {/* 프로젝트 그리드 */}
      <Card className="border-border bg-muted/30">
        <div className="p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-foreground mb-2">
              {t('proj.browse')}
            </h2>
          </div>
          
          <ProjectGrid projects={projects} />
        </div>
      </Card>

      {/* 하단 안내 */}
      <div className="text-center mt-12">
        <div className="inline-flex items-center gap-2 px-4 py-2">
          <span className="text-sm text-muted-foreground">
            {t('proj.more')}
          </span>
        </div>
      </div>
    </div>
  )
}


