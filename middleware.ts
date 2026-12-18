import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import {
  DEFAULT_LOCALE,
  LOCALE_HEADER,
  isLocalizablePath,
  localeFromPathname,
  stripLocale,
} from '@/lib/i18n/config'

// 🔒 보안 헤더. rewrite·redirect·통과·차단 응답 모두에 붙인다.
function withSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  // 서브도메인 구성을 모르므로 includeSubDomains는 넣지 않는다
  response.headers.set('Strict-Transport-Security', 'max-age=31536000')
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  )
  return response
}

const DANGEROUS_UPLOAD_EXTENSIONS = [
  '.sh',
  '.bash',
  '.php',
  '.py',
  '.pl',
  '.cgi',
  '.exe',
  '.bin',
  '.js',
  '.mjs',
  '.ts',
]

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 🌐 /ko/... 는 접두사 없는 주소가 정본이다
  if (pathname === '/ko' || pathname.startsWith('/ko/')) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.slice('/ko'.length) || '/'
    return withSecurityHeaders(NextResponse.redirect(url, 308))
  }

  const locale = localeFromPathname(pathname)
  // 규칙은 접두사를 뗀 경로 기준으로 건다. /en/uploads/x.sh 가 업로드 규칙을 피해가면 안 된다.
  const effectivePath = stripLocale(pathname)

  // 업로드 디렉토리 보안: 스크립트 실행 방지
  if (effectivePath.startsWith('/uploads/')) {
    const filename = effectivePath.split('/').pop() || ''
    if (DANGEROUS_UPLOAD_EXTENSIONS.some((ext) => filename.toLowerCase().endsWith(ext))) {
      return withSecurityHeaders(new NextResponse('Forbidden', { status: 403 }))
    }
  }

  // 🌐 클라이언트가 보낸 x-locale 은 신뢰하지 않는다. 언어 접두사가 있을 때만 여기서 직접 심는다.
  const requestHeaders = new Headers(request.headers)
  requestHeaders.delete(LOCALE_HEADER)

  let response: NextResponse
  if (locale !== DEFAULT_LOCALE && isLocalizablePath(pathname)) {
    requestHeaders.set(LOCALE_HEADER, locale)
    const url = request.nextUrl.clone()
    url.pathname = effectivePath
    response = NextResponse.rewrite(url, { request: { headers: requestHeaders } })
  } else {
    // 접두사가 없거나, /en/admin 처럼 언어가 의미 없는 경로. 후자는 다시 쓰지 않아 404 가 된다.
    response = NextResponse.next({ request: { headers: requestHeaders } })
  }

  // 파일 다운로드 시 Content-Disposition 헤더 추가 (XSS 방지)
  if (effectivePath.startsWith('/api/files/')) {
    response.headers.set('Content-Disposition', 'inline')
    response.headers.set('X-Content-Type-Options', 'nosniff')
  }

  return withSecurityHeaders(response)
}

// 미들웨어 적용 경로 설정
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
