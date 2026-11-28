'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getPost } from '@/services/api'
import { PostDetail as PostDetailType } from '@/types'
import PostDetail from '@/components/post/PostDetail'
import Loading from '@/components/common/Loading'
import { trackPostView } from '@/lib/gtag'

// initialPost: 서버가 렌더링한 공개 글. 없으면(비공개·없는 글) 브라우저에서 불러온다.
export default function PostPageClient({ postId, initialPost }: { postId: string; initialPost?: PostDetailType }) {
  const router = useRouter()
  const [post, setPost] = useState<PostDetailType | null>(initialPost ?? null)

  useEffect(() => {
    // ponytail: 서버에서 이미 그린 글도 한 번 더 조회한다. 조회수 집계가 이 API에 묶여 있고,
    // 봇은 JS를 실행하지 않아 집계에서 빠지는 효과도 있다. 중복 조회가 부담되면 조회수 전용 POST로 분리.
    getPost(parseInt(postId))
      .then((data) => {
        setPost(data)
        trackPostView(postId, data.title)
      })
      .catch((error) => {
        console.error('포스트 로딩 실패:', error)
        if (!initialPost) router.push('/')
      })
  }, [postId, router, initialPost])

  if (!post) return <Loading />

  return (
    <div className="max-w-reading mx-auto">
      <PostDetail post={post} />
    </div>
  )
}
