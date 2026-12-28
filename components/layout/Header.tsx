'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import LocaleLink from '@/components/common/LocaleLink'
import { useT } from '@/lib/i18n/client'
import { useAuth } from '@/contexts/AuthContext'
import { useRef, useState } from 'react'

const NAV = [
  { href: '/career', label: 'nav.profile' },
  { href: '/inspirations', label: 'nav.inspirations' },
] as const

export default function Header() {
  const router = useRouter()
  const t = useT()
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const [logoClickCount, setLogoClickCount] = useState(0)
  const lastClickTimeRef = useRef<number>(0)

  const handleLogoClick = (e: React.MouseEvent) => {
    if (isAuthenticated) return

    const now = Date.now()

    if (now - lastClickTimeRef.current < 1000) {
      const newCount = logoClickCount + 1
      setLogoClickCount(newCount)

      if (newCount >= 5) {
        e.preventDefault()
        setLogoClickCount(0)
        router.push('/auth/login')
        return
      }
    } else {
      setLogoClickCount(1)
    }

    lastClickTimeRef.current = now
  }

  const link = 'text-muted-foreground visited:text-muted-foreground hover:text-foreground'

  return (
    <header className="mx-auto my-8 flex w-full max-w-content flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-4">
      <LocaleLink
        href="/"
        onClick={handleLogoClick}
        className="select-none text-2xl text-foreground visited:text-foreground"
      >
        {t('site.title')}
      </LocaleLink>

      <nav className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        {NAV.map((item) => (
          <LocaleLink key={item.href} href={item.href} className={link}>
            {t(item.label)}
          </LocaleLink>
        ))}

        {isAuthenticated && (
          <>
            {isAdmin ? (
              <>
                <Link href="/admin/posts/new" className={link}>
                  글쓰기
                </Link>
                <Link href="/admin" className={link}>
                  관리자
                </Link>
              </>
            ) : (
              <span className="text-muted-foreground">{user?.name}</span>
            )}
            <button type="button" onClick={logout} className="text-muted-foreground hover:text-foreground">
              {t('header.logout')}
            </button>
          </>
        )}
      </nav>
    </header>
  )
}
