'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { searchPosts } from '@/services/api'
import { PostSummary, PageResponse } from '@/types'
import PostCard from '@/components/post/PostCard'
import Loading from '@/components/common/Loading'
import { trackSearch } from '@/lib/gtag'
import { useLocale, useT } from '@/lib/i18n/client'
import { localePath } from '@/lib/i18n/config'

function SearchContent() {
  const searchParams = useSearchParams()
  const t = useT()
  const locale = useLocale()
  const keyword = searchParams.get('q') || ''
  
  const [posts, setPosts] = useState<PageResponse<PostSummary> | null>(null)
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState(keyword)

  useEffect(() => {
    if (keyword) {
      handleSearch(keyword)
    }
  }, [keyword, locale])

  const handleSearch = async (term: string) => {
    if (!term.trim()) return

    setLoading(true)
    try {
      const results = await searchPosts(term, 0, 10, locale)
      setPosts(results)
      
      // 검색 추적
      trackSearch(term, results.totalElements)
    } catch (error) {
      console.error('검색 실패:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchTerm.trim()) {
      window.location.href = localePath(locale, `/search?q=${encodeURIComponent(searchTerm)}`)
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold mb-8">{t('search.title')}</h1>

      <form onSubmit={handleSubmit} className="mb-8">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t('search.placeholder')}
            className="flex-1 px-3 py-2 border border-border focus:outline-none focus:ring-1 focus:ring-ring bg-background text-foreground"
          />
          <button
            type="submit"
            className="px-4 py-2 border border-border hover:bg-muted"
          >
            {t('search.button')}
          </button>
        </div>
      </form>

      {loading && <Loading />}

      {posts && !loading && (
        <>
          <p className="text-muted-foreground mb-6">
            {t('search.result', { keyword, count: posts.totalElements })}
          </p>

          {posts.content.length > 0 ? (
            <div className="border-t border-border">
              {posts.content.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-xl">{t('search.none')}</p>
            </div>
          )}
        </>
      )}
    </>
  )
}

export default function SearchPage() {
  return (
    <div className="max-w-6xl mx-auto">
      <Suspense fallback={<Loading />}>
        <SearchContent />
      </Suspense>
    </div>
  )
}

