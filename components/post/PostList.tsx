'use client'

import { PageResponse, PostSummary } from '@/types'
import PostCard from './PostCard'
import { useT } from '@/lib/i18n/client'

interface PostListProps {
  initialData: PageResponse<PostSummary>
  isLoading?: boolean
  hasMore?: boolean
}

export default function PostList({ initialData, isLoading = false, hasMore = true }: PostListProps) {
  const t = useT()
  return (
    <div>
      <div className="border-t border-border">
        {initialData.content.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>

      {initialData.content.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">{t('post.noPosts')}</p>
      )}

      {isLoading && (
        <p className="py-8 text-center text-sm text-muted-foreground">{t('common.loading')}</p>
      )}

      {!hasMore && initialData.content.length > 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">{t('post.noMore')}</p>
      )}
    </div>
  )
}

