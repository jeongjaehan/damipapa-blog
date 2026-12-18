import type { Metadata } from 'next'
import { Noto_Serif_KR } from 'next/font/google'
import Script from 'next/script'
import { Suspense } from 'react'
import './globals.css'
import { AuthProvider } from '@/contexts/AuthContext'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Analytics from '@/components/common/Analytics'
import Loading from '@/components/common/Loading'
import { getT } from '@/lib/i18n/server'
import { HTML_LANG, OG_LOCALE } from '@/lib/i18n/config'

const serif = Noto_Serif_KR({
  weight: ['400', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-serif',
})

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getT()
  const siteTitle = t('site.title')
  const description = t('site.description')
  const author = t('site.author')
  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: siteTitle,
      template: `%s | ${siteTitle}`,
    },
    description,
    keywords: t('site.keywords').split(', '),
    authors: [{ name: author }],
    creator: author,
    publisher: author,
    robots: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
      googleBot: 'index, follow',
    },
    openGraph: {
      type: 'website',
      locale: OG_LOCALE[locale],
      url: baseUrl,
      siteName: siteTitle,
      title: siteTitle,
      description,
      images: [
        {
          url: `${baseUrl}/og-image.png`,
          width: 1200,
          height: 630,
          alt: siteTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: siteTitle,
      description,
    },
    icons: {
      // 다양한 해상도 favicon (ICO 파일 우선, PNG 보조)
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: '/favicon_16x16.png', sizes: '16x16', type: 'image/png' },
        { url: '/favicon_32x32.png', sizes: '32x32', type: 'image/png' },
        { url: '/favicon_48x48.png', sizes: '48x48', type: 'image/png' },
        { url: '/favicon_64x64.png', sizes: '64x64', type: 'image/png' },
      ],
    
      // Apple 디바이스용 터치 아이콘 (iPhone/iPad 홈 화면)
      apple: [
        { url: '/favicon_180x180.png', sizes: '180x180', type: 'image/png' },
      ],
    
      // Android Chrome 및 기타 디바이스용
      other: [
        {
          rel: 'icon',
          url: '/favicon_192x192.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          rel: 'icon', 
          url: '/favicon_512x512.png',
          sizes: '512x512',
          type: 'image/png',
        },
      ],
    },
    manifest: '/manifest.json',
    alternates: { types: { 'application/rss+xml': '/rss.xml' } },
  }
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
  const { locale } = await getT()

  return (
    <html lang={HTML_LANG[locale]}>
      <body className={serif.variable}>
        {/* Google Analytics 4 */}
        {gaMeasurementId && gaMeasurementId !== 'your_ga_id' && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaMeasurementId}', {
                  page_path: window.location.pathname,
                });
              `}
            </Script>
          </>
        )}
        
        <AuthProvider>
          <Suspense fallback={<Loading />}>
            <Analytics />
          </Suspense>
          <div className="min-h-screen flex flex-col bg-background">
            <Header />
            <main className="flex-grow mx-auto w-full max-w-content px-4 py-10 bg-background">
              {children}
            </main>
            <Footer />
          </div>
        </AuthProvider>
      </body>
    </html>
  )
}

