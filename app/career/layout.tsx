import { Metadata } from 'next'
import { readCareerData } from '@/lib/career'
import { getT } from '@/lib/i18n/server'
import { OG_LOCALE, localePath } from '@/lib/i18n/config'

async function getCareerData() {
  try {
    // 실제 career.json 파일에서 데이터를 읽어옴
    return await readCareerData()
  } catch (error) {
    console.error('Career data 로딩 실패:', error)
    // 에러 발생 시 기본값 반환
    return {
      profile: {
        name: '다미파파',
        bio: 'Senior Developer',
        avatar: null
      }
    }
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const [data, { locale, t }] = await Promise.all([getCareerData(), getT()])
  const name = data.profile?.name || t('site.author')
  const bio = data.profile?.bio || 'Senior Developer'
  const title = t('career.metaTitle', { name })
  const ogDescription = t('career.ogDescription', { name, bio })

  return {
    title: `${title} | ${t('site.title')}`,
    description: t('career.metaDescription', { name, bio }),
    keywords: t('career.metaKeywords', { name, bio }),
    openGraph: {
      title,
      description: ogDescription,
      type: 'profile',
      locale: OG_LOCALE[locale],
      url: `https://damipapa.com${localePath(locale, '/career')}`,
      siteName: t('site.title'),
      images: [
        {
          url: data.profile?.avatar || 'https://damipapa.com/og-career.jpg',
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: ogDescription,
      images: [data.profile?.avatar || 'https://damipapa.com/og-career.jpg'],
    },
  }
}

export default function CareerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
