'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import LocaleLink from '@/components/common/LocaleLink'
import LanguageSwitcher from './LanguageSwitcher'
import { useT } from '@/lib/i18n/client'
import { useAuth } from '@/contexts/AuthContext'
import { useRef, useState } from 'react'

const NAV = [
  { href: '/', label: 'nav.home' },
  { href: '/career', label: 'nav.profile' },
  { href: '/projects', label: 'nav.playground' },
  { href: '/inspirations', label: 'nav.inspirations' },
  { href: '/search', label: 'nav.search' },
] as const

function Sep() {
  return <span aria-hidden="true" className="text-border">|</span>
}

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

  return (
    <header className="w-full border-b border-border">
      <div className="mx-auto w-full max-w-content px-4 pt-8 pb-3">
        <LocaleLink
          href="/"
          onClick={handleLogoClick}
          className="select-none text-2xl font-bold text-foreground visited:text-foreground hover:text-link"
        >
          {t('site.title')}
        </LocaleLink>

        <nav className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          {NAV.map((item, i) => (
            <span key={item.href} className="flex items-center gap-x-2">
              {i > 0 && <Sep />}
              <LocaleLink
                href={item.href}
                className="text-foreground visited:text-foreground hover:text-link"
              >
                {t(item.label)}
              </LocaleLink>
            </span>
          ))}

          <Sep />
          <a
            href="https://github.com/jeongjaehan/damipapa-blog"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground visited:text-foreground hover:text-link"
          >
            GitHub
          </a>

          {isAuthenticated && (
            <>
              <Sep />
              {isAdmin ? (
                <>
                  <Link
                    href="/admin/posts/new"
                    className="text-foreground visited:text-foreground hover:text-link"
                  >
                    글쓰기
                  </Link>
                  <Sep />
                  <Link
                    href="/admin"
                    className="text-foreground visited:text-foreground hover:text-link"
                  >
                    관리자
                  </Link>
                </>
              ) : (
                <span className="text-muted-foreground">{user?.name}</span>
              )}
              <Sep />
              <button
                type="button"
                onClick={logout}
                className="text-foreground hover:text-link"
              >
                {t('header.logout')}
              </button>
            </>
          )}
        </nav>

        <LanguageSwitcher />
      </div>
    </header>
  )
}
