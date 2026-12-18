'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getPost } from '@/services/api'
import { PostDetail as PostDetailType } from '@/types'
import PostDetail from '@/components/post/PostDetail'
import Loading from '@/components/common/Loading'
import { trackPostView } from '@/lib/gtag'
import { useLocale } from '@/lib/i18n/client'
import { localePath } from '@/lib/i18n/config'

// initialPost: 서버가 렌더링한 공개 글(현재 언어에 맞춘 제목·본문). 없으면(비공개·없는 글) 브라우저에서 불러온다.
// notice: 서버가 고른 번역 상태. translated 면 번역문, missing 이면 번역이 없어 한국어 원문을 보여 주는 중.
export default function PostPageClient({
  postId,
  initialPost,
  notice,
}: {
  postId: string
  initialPost?: PostDetailType
  notice?: 'translated' | 'missing'
}) {
  const router = useRouter()
  const locale = useLocale()
  const [post, setPost] = useState<PostDetailType | null>(initialPost ?? null)

  useEffect(() => {
    // ponytail: 서버에서 이미 그린 글도 한 번 더 조회한다. 조회수 집계가 이 API 에 묶여 있고,
    // 봇은 JS를 실행하지 않아 집계에서 빠지는 효과도 있다. 중복 조회가 부담되면 조회수 전용 POST로 분리.
    // API 는 항상 한국어 원문을 주므로, 서버가 고른 제목·본문(번역문일 수 있음)은 덮어쓰지 않는다.
    getPost(parseInt(postId))
      .then((data) => {
        setPost(initialPost ? { ...data, title: initialPost.title, content: initialPost.content } : data)
        trackPostView(postId, data.title)
      })
      .catch((error) => {
        console.error('포스트 로딩 실패:', error)
        if (!initialPost) router.push(localePath(locale, '/'))
      })
  }, [postId, router, initialPost, locale])

  if (!post) return <Loading />

  return (
    <div className="max-w-reading mx-auto">
      <PostDetail post={post} notice={initialPost ? notice : undefined} />
    </div>
  )
}
