'use client'

import { format } from 'date-fns'
import { PostSummary } from '@/types'
import LocaleLink from '@/components/common/LocaleLink'
import { useT, useLocale } from '@/lib/i18n/client'
import { formatNumber } from '@/lib/i18n/format'

interface PostCardProps {
  post: PostSummary
}

export default function PostCard({ post }: PostCardProps) {
  const t = useT()
  const locale = useLocale()
  return (
    <article className="border-b border-border py-5">
      <p className="text-sm text-muted-foreground">
        {format(new Date(post.createdAt), 'yyyy.MM.dd')}
      </p>

      <h2 className="mt-1 text-lg font-bold leading-snug">
        <LocaleLink
          href={`/posts/${post.id}`}
          className="text-foreground underline visited:text-link-visited hover:text-link"
        >
          {post.title}
        </LocaleLink>
      </h2>

      <p className="mt-1.5 text-sm text-muted-foreground">
        {post.tags && post.tags.length > 0 && (
          <>
            {post.tags.slice(0, 5).map((tag) => (
              <LocaleLink
                key={tag}
                href={`/?tag=${tag}`}
                className="mr-2 underline text-muted-foreground visited:text-link-visited hover:text-link"
              >
                #{tag}
              </LocaleLink>
            ))}
            <span aria-hidden="true" className="mx-1 text-border">·</span>
          </>
        )}
        {post.authorName}
        <span aria-hidden="true" className="mx-1 text-border">·</span>
        {t('common.viewCount', { count: formatNumber(locale, post.viewCount) })}
      </p>
    </article>
  )
}

