'use client'

import LocaleLink from '@/components/common/LocaleLink'
import { ProjectListItem } from '@/types'
import { generateIconText, getStatusColor } from '@/utils/korean'
import { useT } from '@/lib/i18n/client'
import { statusLabel } from '@/lib/i18n/format'

interface ProjectCardProps {
  project: ProjectListItem
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const t = useT()
  const iconText = generateIconText(project.title)
  const statusColor = getStatusColor(project.status)
  const statusText = statusLabel(t, project.status)

  return (
    <LocaleLink href={`/projects/${project.slug}`}>
      <div className="group flex flex-col items-center space-y-2 p-3 hover:bg-muted cursor-pointer">
        {/* 앱 아이콘 */}
        <div className="relative">
          <div
            className="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center text-white font-bold text-lg sm:text-xl"
            style={{
              backgroundColor: project.iconColor
            }}
          >
            {project.iconType === 'image' && project.icon ? (
              <img 
                src={project.icon} 
                alt={project.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-white font-bold select-none">
                {project.iconType === 'text' && project.icon ? project.icon : iconText}
              </span>
            )}
          </div>
          
          {/* 상태 뱃지 */}
          <div 
            className="absolute -top-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 border border-border"
            style={{ backgroundColor: statusColor }}
            title={statusText}
          />
        </div>

        {/* 프로젝트 정보 */}
        <div className="text-center space-y-1 min-h-[3rem] flex flex-col justify-center">
          <h3 className="text-sm sm:text-base font-medium text-foreground leading-tight break-words max-w-[80px] sm:max-w-[100px]">
            {project.title}
          </h3>
          {project.description && (
            <p className="text-xs text-muted-foreground leading-tight break-words max-w-[80px] sm:max-w-[100px]">
              {project.description.length > 20 
                ? `${project.description.slice(0, 20)}...` 
                : project.description
              }
            </p>
          )}
        </div>

        {/* 진행 상태 라벨 */}
        <div>
          <span
            className="px-2 py-1 text-xs font-medium border border-border"
            style={{ backgroundColor: statusColor }}
          >
            {statusText}
          </span>
        </div>
      </div>
    </LocaleLink>
  )
}
