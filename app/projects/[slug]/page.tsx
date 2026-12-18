import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import { getProject, getAllProjectSlugs } from '@/utils/projects'
import ProjectDetail from '@/components/projects/ProjectDetail'
import LocaleLink from '@/components/common/LocaleLink'
import { getT } from '@/lib/i18n/server'
import { OG_LOCALE } from '@/lib/i18n/config'

interface ProjectPageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  const slugs = await getAllProjectSlugs()
  return slugs.map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params
  const project = await getProject(slug)
  const { locale, t } = await getT()
  
  if (!project) {
    return {
      title: t('proj.notFound'),
    }
  }

  return {
    title: t('proj.detailTitle', { title: project.title }), // 사이트 이름은 layout의 title.template이 붙인다
    description: project.description,
    keywords: t('proj.detailKeywords', { title: project.title, category: project.category, stack: project.tech_stack.join(', ') }),
    openGraph: {
      title: project.title,
      description: project.description,
      type: 'article',
      locale: OG_LOCALE[locale],
      url: `https://damipapa.com/projects/${slug}`,
    },
  }
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params
  const project = await getProject(slug)
  const { t } = await getT()

  if (!project) {
    notFound()
  }

  return (
    <div className="px-4 py-4">
      {/* 뒤로 가기 버튼 */}
      <div className="mb-4 sm:mb-6">
        <LocaleLink href="/projects" className="text-sm text-link hover:underline sm:text-base">
          {t('proj.back')}
        </LocaleLink>
      </div>

      {/* 프로젝트 상세 정보 */}
      <ProjectDetail project={project} />
    </div>
  )
}


