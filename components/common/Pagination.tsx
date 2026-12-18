'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useT } from '@/lib/i18n/client'

interface PaginationProps {
  currentPage: number
  totalPages: number
}

export default function Pagination({ currentPage, totalPages }: PaginationProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const t = useT()

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', page.toString())
    router.push(`?${params.toString()}`)
  }

  const renderPageNumbers = () => {
    const pages = []
    const maxVisiblePages = 5
    let startPage = Math.max(0, currentPage - Math.floor(maxVisiblePages / 2))
    let endPage = Math.min(totalPages - 1, startPage + maxVisiblePages - 1)

    if (endPage - startPage < maxVisiblePages - 1) {
      startPage = Math.max(0, endPage - maxVisiblePages + 1)
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => handlePageChange(i)}
          className={`px-2 py-1 ${
            currentPage === i
              ? 'font-bold text-foreground'
              : 'text-link hover:underline'
          }`}
        >
          {i + 1}
        </button>
      )
    }

    return pages
  }

  return (
    <div className="flex justify-center items-center gap-2">
      <button
        onClick={() => handlePageChange(currentPage - 1)}
        disabled={currentPage === 0}
        className="px-2 py-1 text-link hover:underline disabled:text-muted-foreground disabled:no-underline"
      >
        {t('common.prev')}
      </button>

      {renderPageNumbers()}

      <button
        onClick={() => handlePageChange(currentPage + 1)}
        disabled={currentPage === totalPages - 1}
        className="px-2 py-1 text-link hover:underline disabled:text-muted-foreground disabled:no-underline"
      >
        {t('common.next')}
      </button>
    </div>
  )
}
