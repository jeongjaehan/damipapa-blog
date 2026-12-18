'use client'

import { Project, ProjectLinks } from '@/types'
import { generateIconText, getStatusColor } from '@/utils/korean'
import { useLocale, useT } from '@/lib/i18n/client'
import { formatAgo, statusLabel } from '@/lib/i18n/format'
import { INTL_TAG } from '@/lib/i18n/config'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import MermaidDiagram from './MermaidDiagram'
import AppStoreLinks from './AppStoreLinks'

interface ProjectDetailProps {
  project: Project
}

export default function ProjectDetail({ project }: ProjectDetailProps) {
  const t = useT()
  const locale = useLocale()
  const iconText = generateIconText(project.title)
  const statusColor = getStatusColor(project.status)
  const statusText = statusLabel(t, project.status)

  // 마크다운 컴포넌트 정의
  const markdownComponents = {
    h1: ({ children }: any) => (
      <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-4 sm:mb-6 mt-6 sm:mt-8 first:mt-0 break-words">{children}</h1>
    ),
    h2: ({ children }: any) => (
      <h2 className="text-xl sm:text-2xl font-semibold text-foreground mb-3 sm:mb-4 mt-5 sm:mt-6 break-words">{children}</h2>
    ),
    h3: ({ children }: any) => (
      <h3 className="text-lg sm:text-xl font-medium text-foreground mb-2 sm:mb-3 mt-4 sm:mt-5 break-words">{children}</h3>
    ),
    p: ({ children }: any) => (
      <p className="text-foreground leading-relaxed mb-3 sm:mb-4 break-words max-w-full overflow-hidden">{children}</p>
    ),
    ul: ({ children }: any) => (
      <ul className="list-disc list-inside text-foreground mb-3 sm:mb-4 space-y-1 ml-2 sm:ml-0">{children}</ul>
    ),
    ol: ({ children }: any) => (
      <ol className="list-decimal list-inside text-foreground mb-3 sm:mb-4 space-y-1 ml-2 sm:ml-0">{children}</ol>
    ),
    li: ({ children }: any) => (
      <li className="ml-1 sm:ml-2 break-words">{children}</li>
    ),
    blockquote: ({ children }: any) => (
      <blockquote className="border-l-4 border-primary/50 dark:border-primary/30 pl-3 sm:pl-4 italic text-foreground/90 my-3 sm:my-4 break-words">
        {children}
      </blockquote>
    ),
    code: ({ children, className }: any) => {
      const isBlock = className?.includes('language-mermaid')
      
      if (isBlock && className?.includes('language-mermaid')) {
        return <MermaidDiagram chart={String(children)} className="my-4 sm:my-6" />
      }
      
      if (isBlock) {
        return (
          <div className="my-3 sm:my-4 -mx-2 sm:mx-0 overflow-hidden">
            <pre className="bg-muted border border-border p-4 overflow-x-auto text-sm max-w-full">
              <code translate="no" className={`${className} block max-w-full overflow-x-auto whitespace-pre-wrap break-words text-foreground`}>
                {children}
              </code>
            </pre>
          </div>
        )
      }
      
      return (
        <code translate="no" className="bg-muted px-1.5 sm:px-2 py-0.5 sm:py-1 rounded text-xs sm:text-sm font-mono break-all max-w-full inline-block text-foreground">
          {children}
        </code>
      )
    },
    strong: ({ children }: any) => (
      <strong className="font-semibold text-foreground break-words max-w-full overflow-hidden">{children}</strong>
    ),
    a: ({ children, href }: any) => (
      <a 
        href={href} 
        target="_blank" 
        rel="noopener noreferrer"
        className="text-link underline break-all max-w-full overflow-hidden inline-block hover:text-link/80"
      >
        {children}
      </a>
    ),
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* 프로젝트 헤더 */}
      <Card className="border-border mb-6 sm:mb-8">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="flex items-start gap-4 sm:gap-6 mb-4 sm:mb-6">
            {/* 프로젝트 아이콘 */}
            <div
              className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 flex items-center justify-center text-white font-bold text-lg sm:text-xl lg:text-2xl flex-shrink-0"
              style={{
                backgroundColor: project.icon.color
              }}
            >
              {project.icon.type === 'image' ? (
                <img 
                  src={project.icon.value} 
                  alt={project.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white font-bold select-none">
                  {project.icon.value || iconText}
                </span>
              )}
            </div>

            {/* 프로젝트 정보 */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-col gap-2 mb-3 sm:mb-4">
                <h1 className="text-2xl font-bold text-foreground break-words hyphens-auto leading-tight">
                  {project.title}
                </h1>
                <Badge
                  className="w-fit text-white text-xs sm:text-sm px-2 sm:px-3 py-1 rounded-none"
                  style={{ backgroundColor: statusColor }}
                >
                  {statusText}
                </Badge>
              </div>

              <p className="text-base sm:text-lg text-muted-foreground mb-3 sm:mb-4 leading-relaxed break-words">
                {project.subtitle}
              </p>

              <p className="text-sm sm:text-base text-foreground mb-4 sm:mb-6 break-words leading-relaxed">
                {project.description}
              </p>

              {/* 메타 정보 */}
              <div className="space-y-2 sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0 text-xs sm:text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span className="flex-shrink-0">{t('proj.tag')}</span>
                  <span className="break-words">{project.category}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex-shrink-0">{t('proj.update')}</span>
                  <span className="break-words">
                    {t('proj.updatedAgo', { ago: formatAgo(locale, project.updated_at) })}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 기술 스택 */}
          {project.tech_stack && project.tech_stack.length > 0 && (
            <div className="mb-4 sm:mb-6">
              <div className="flex items-center gap-2 mb-2 sm:mb-3">
                <span className="text-xs sm:text-sm font-medium text-foreground">{t('proj.stack')}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {project.tech_stack.map((tech, index) => (
                  <Badge key={index} variant="secondary" className="text-xs px-2 py-1 break-words rounded-none">
                    {tech}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* 주요 기능 */}
          {project.features && project.features.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 sm:mb-3">
                <span className="text-xs sm:text-sm font-medium text-foreground">{t('proj.features')}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {project.features.map((feature, index) => (
                  <Badge key={index} variant="outline" className="text-xs px-2 py-1 break-words rounded-none">
                    {feature}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* 프로젝트 상세 내용 */}
      <div className="grid gap-4 sm:gap-6 lg:gap-8">
        <div>
          <Card className="border-border">
            <div className="p-4 sm:p-6 lg:p-8">
              <div className="prose prose-gray max-w-none break-words overflow-hidden">
                <div className="max-w-full overflow-x-hidden">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={markdownComponents}
                  >
                    {project.content}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* 사이드바 */}
        <div className="space-y-4 sm:space-y-6">
          {/* 다운로드 링크 */}
          <Card className="border-border">
            <div className="p-4 sm:p-6">
              <AppStoreLinks links={project.links} title={project.title} />
            </div>
          </Card>

          {/* 프로젝트 정보 */}
          <Card className="border-border">
            <div className="p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4">{t('proj.info')}</h3>
              
              <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <span className="text-muted-foreground font-medium">{t('proj.status')}</span>
                  <Badge
                    className="w-fit text-white text-xs px-2 py-1 rounded-none"
                    style={{ backgroundColor: statusColor }}
                  >
                    {statusText}
                  </Badge>
                </div>
                
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <span className="text-muted-foreground font-medium">{t('proj.category')}</span>
                  <span className="text-foreground break-words">{project.category}</span>
                </div>
                
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <span className="text-muted-foreground font-medium">{t('proj.startedAt')}</span>
                  <span className="text-foreground">
                    {new Date(project.created_at).toLocaleDateString(INTL_TAG[locale])}
                  </span>
                </div>
                
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                  <span className="text-muted-foreground font-medium">{t('proj.lastUpdated')}</span>
                  <span className="text-foreground">
                    {new Date(project.updated_at).toLocaleDateString(INTL_TAG[locale])}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
