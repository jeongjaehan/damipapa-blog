'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import LocaleLink from '@/components/common/LocaleLink'
import { renderRich } from '@/lib/i18n/rich'
import { useLocale, useT } from '@/lib/i18n/client'
import { formatYearMonth } from '@/lib/i18n/format'
import api from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'
import { InspirationSummary, InspirationView, youtubeId } from '@/lib/inspiration'

const field = 'w-full border border-border bg-background px-2 py-1 text-sm'
const textBtn = 'text-foreground underline underline-offset-4 hover:text-link disabled:opacity-50'
const label = 'mt-4 block text-sm font-semibold'
const mark = { backgroundImage: 'linear-gradient(transparent 58%, #ffe45c 58%)' }
const TINTS = ['#eef1f6', '#f4efe4', '#eef4ee', '#f6eeee', '#f1eef6']

// 서버·브라우저 시간대가 달라도 같은 값이 나오도록 KST 고정.
const kstDate = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
const tagHref = (tag: string) => `/inspirations?tag=${encodeURIComponent(tag)}`

function Sep() {
  return <span aria-hidden="true" className="text-border">|</span>
}

function Thumb({ src, title, source, tint }: { src: string | null; title: string; source: string; tint: string }) {
  const [failed, setFailed] = useState(false)
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="aspect-video w-full border border-border object-cover"
      />
    )
  }
  return (
    <span
      className="relative block aspect-video w-full overflow-hidden border border-border text-[#1a1a1a]"
      style={{ background: tint, containerType: 'inline-size' }}
    >
      <span className="absolute left-[8%] top-[9%] font-sans text-[11px] opacity-90 max-[600px]:hidden">{source}</span>
      <span
        className="absolute bottom-[10%] left-[8%] right-[8%] line-clamp-3 font-bold leading-[1.35]"
        style={{ fontSize: 'clamp(11px, 4.6cqw, 22px)' }}
      >
        {title}
      </span>
    </span>
  )
}

const thumbOf = (i: { url: string; image: string | null; thumb?: string | null }) =>
  i.thumb ?? i.image ?? null

function Row({
  item,
  isAdmin,
  busy,
  onEdit,
  onDelete,
}: {
  item: InspirationView
  isAdmin: boolean
  busy: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const t = useT()
  const tint = TINTS[item.id % TINTS.length]
  return (
    <article className="grid grid-cols-[120px_1fr] items-start gap-4 py-4 min-[601px]:grid-cols-[176px_1fr]">
      <a href={item.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
        <Thumb src={thumbOf(item)} title={item.title} source={item.source} tint={tint} />
      </a>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-x-2 text-[13px] leading-[1.7] text-muted-foreground">
          <span>{item.kind === '영상' ? t('insp.kindVideo') : t('insp.kindText')}</span>
          <Sep />
          {item.source && (
            <>
              <span>{item.source}</span>
              <Sep />
            </>
          )}
          <span>{kstDate(item.createdAt).replace(/-/g, '.')}</span>
        </div>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="break-words font-semibold text-foreground underline underline-offset-[3px] visited:text-link-visited hover:text-link"
        >
          {item.title}
        </a>
        {item.line && (
          <p className="mt-0.5 text-[15px] leading-[1.7]">
            <span style={mark} className="px-px">{item.line}</span>
          </p>
        )}
        {item.note && <p className="mt-1 whitespace-pre-wrap text-[13px] leading-[1.8] text-muted-foreground">{item.note}</p>}
        {item.tags.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
            {item.tags.map((tag) => (
              <LocaleLink key={tag} href={tagHref(tag)} className="hover:text-link">#{tag}</LocaleLink>
            ))}
          </div>
        )}
        {isAdmin && (
          <div className="mt-1 flex gap-3 text-sm text-muted-foreground">
            <button type="button" onClick={onEdit} className={textBtn}>수정</button>
            <button type="button" onClick={onDelete} disabled={busy} className={textBtn}>삭제</button>
          </div>
        )}
      </div>
    </article>
  )
}

interface Draft {
  url: string
  title: string
  source: string
  image: string | null
  line: string
  note: string
  tags: string[]
}
const emptyDraft: Draft = { url: '', title: '', source: '', image: null, line: '', note: '', tags: [] }

function Form({
  editing,
  knownTags,
  onDone,
}: {
  editing: InspirationView | null
  knownTags: string[]
  onDone: () => void
}) {
  const router = useRouter()
  const [d, setD] = useState<Draft>(() => (editing ? { ...editing } : emptyDraft))
  const [newTag, setNewTag] = useState('')
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [hint, setHint] = useState('')
  const fetched = useRef(editing?.url ?? '')
  const set = (p: Partial<Draft>) => setD((prev) => ({ ...prev, ...p }))

  const load = async (raw: string) => {
    const url = raw.trim()
    if (url === fetched.current) return
    try {
      const u = new URL(url)
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return
    } catch {
      return
    }
    fetched.current = url
    setLoading(true)
    setHint('')
    try {
      const { data } = await api.post('/admin/inspirations/preview', { url })
      set({ title: data.title, source: data.source, image: data.image ?? null })
    } catch (e: any) {
      setHint(e?.response?.data?.message || '정보를 불러오지 못했습니다. 직접 입력해 주세요.')
    } finally {
      setLoading(false)
    }
  }

  const toggle = (t: string) =>
    set({ tags: d.tags.includes(t) ? d.tags.filter((x) => x !== t) : [...d.tags, t] })

  const addTag = () => {
    const t = newTag.trim()
    if (t && !d.tags.includes(t)) set({ tags: [...d.tags, t] })
    setNewTag('')
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (editing) await api.put(`/admin/inspirations/${editing.id}`, d)
      else await api.post('/admin/inspirations', d)
      router.refresh()
      onDone()
    } catch (err: any) {
      setError(err?.response?.data?.message || '요청에 실패했습니다')
    } finally {
      setBusy(false)
    }
  }

  const yt = youtubeId(d.url)
  const previewThumb = yt ? `https://i.ytimg.com/vi/${yt}/mqdefault.jpg` : d.image
  const chips = [...new Set([...knownTags, ...d.tags])]

  return (
    <form onSubmit={save} className="mt-4 border border-border p-5 text-[15px]">
      <label htmlFor="insp-url" className="block text-sm font-semibold">주소</label>
      <input
        id="insp-url"
        className={`${field} mt-1`}
        placeholder="https://"
        value={d.url}
        onChange={(e) => set({ url: e.target.value })}
        onBlur={(e) => load(e.target.value)}
        onPaste={(e) => load(e.clipboardData.getData('text'))}
        required
      />
      <p className="mt-1 text-[13px] text-muted-foreground">
        {loading ? '불러오는 중' : hint || '붙여 넣으면 제목과 출처가 자동으로 채워집니다. 고칠 수 있습니다.'}
      </p>

      <label htmlFor="insp-title" className={label}>제목</label>
      <input id="insp-title" className={`${field} mt-1`} value={d.title} maxLength={200} onChange={(e) => set({ title: e.target.value })} required />
      <label htmlFor="insp-source" className={label}>출처</label>
      <input id="insp-source" className={`${field} mt-1`} value={d.source} maxLength={200} onChange={(e) => set({ source: e.target.value })} />

      {d.url && d.title && (
        <div className="mt-3 grid grid-cols-1 gap-3 bg-muted p-3 text-sm min-[601px]:grid-cols-[176px_1fr]">
          <Thumb src={previewThumb} title={d.title} source={d.source} tint={TINTS[0]} key={previewThumb ?? 'none'} />
          <div>
            <div className="font-semibold underline underline-offset-[3px]">{d.title}</div>
            <div className="text-[13px] text-muted-foreground">
              {yt ? '영상' : '글'} <Sep /> {d.source}
            </div>
          </div>
        </div>
      )}

      <label htmlFor="insp-line" className={label}>가져간 한 줄</label>
      <input id="insp-line" className={`${field} mt-1`} value={d.line} maxLength={300} onChange={(e) => set({ line: e.target.value })} required />
      <label htmlFor="insp-note" className={label}>소감 (선택)</label>
      <textarea id="insp-note" className={`${field} mt-1`} rows={4} value={d.note} maxLength={5000} onChange={(e) => set({ note: e.target.value })} />

      <span className={label}>주제</span>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[13px]">
        {chips.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={d.tags.includes(t)}
            onClick={() => toggle(t)}
            className={`border px-2.5 ${d.tags.includes(t) ? 'border-foreground bg-foreground text-background' : 'border-border'}`}
          >
            {t}
          </button>
        ))}
        <input
          className="w-28 border border-border bg-background px-2 text-[13px]"
          placeholder="+ 새 주제"
          aria-label="새 주제"
          value={newTag}
          maxLength={30}
          onChange={(e) => setNewTag(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addTag()
            }
          }}
        />
      </div>

      <div className="mt-5 flex gap-4">
        <button type="submit" disabled={busy} className={`${textBtn} font-semibold`}>
          {editing ? '수정 저장' : '기록 남기기'}
        </button>
        {editing && <button type="button" onClick={onDone} className={textBtn}>취소</button>}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </form>
  )
}

export default function InspirationBoard({
  items,
  summary,
  tag,
  knownTags,
}: {
  items: InspirationView[]
  summary: InspirationSummary
  tag: string | null
  knownTags: string[]
}) {
  const router = useRouter()
  const t = useT()
  const locale = useLocale()
  const { isAdmin } = useAuth()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<InspirationView | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const remove = async (item: InspirationView) => {
    if (!confirm('이 기록을 삭제할까요?')) return
    setBusy(true)
    setError('')
    try {
      await api.delete(`/admin/inspirations/${item.id}`)
      if (editing?.id === item.id) setEditing(null)
      router.refresh()
    } catch (e: any) {
      setError(e?.response?.data?.message || '요청에 실패했습니다')
    } finally {
      setBusy(false)
    }
  }

  const { tags, sources, video, text, total } = summary
  const top = tags.slice(0, 2).map(([t]) => t)
  const maxTag = tags[0]?.[1] ?? 1
  const link = 'underline underline-offset-[5px] decoration-1 hover:text-link'

  const months: { key: string; items: InspirationView[] }[] = []
  for (const it of items) {
    const key = kstDate(it.createdAt).slice(0, 7)
    const last = months[months.length - 1]
    if (last?.key === key) last.items.push(it)
    else months.push({ key, items: [it] })
  }

  const formOpen = open || editing !== null

  return (
    <div className="px-4 py-8">
      <h1 className="text-2xl font-bold">{t('insp.title')}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t('insp.intro')}</p>

      {isAdmin && (
        <div className="mt-4 text-sm">
          {!formOpen && (
            <button type="button" onClick={() => setOpen(true)} className={textBtn}>기록 남기기</button>
          )}
          {formOpen && (
            <Form
              key={editing?.id ?? 'new'}
              editing={editing}
              knownTags={knownTags}
              onDone={() => {
                setEditing(null)
                setOpen(false)
              }}
            />
          )}
          {error && <p className="mt-2 text-red-600">{error}</p>}
        </div>
      )}

      {top.length > 0 && (
        <>
          <p className="mt-6 text-[1.55rem] font-bold leading-[1.7] tracking-[-0.01em] max-[600px]:text-[1.3rem]">
            {renderRich(t.raw(sources[0] ? 'insp.headline' : 'insp.headlineNoSource'), {
              tags: top.flatMap((name, i) => [
                i > 0 ? t('insp.listSeparator') : null,
                <LocaleLink key={name} href={tagHref(name)} className={link}>{name}</LocaleLink>,
              ]),
              source: sources[0]?.[0],
            })}
          </p>
          <p className="mt-2 text-[13px] text-muted-foreground">{t('insp.basis', { count: total })}</p>
        </>
      )}

      {total > 0 && (
        <section className="mt-7 grid grid-cols-1 gap-6 border-y border-border py-5 min-[601px]:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <h3 className="mb-2 text-sm font-semibold">{t('insp.topics')}</h3>
            {tags.slice(0, 6).map(([name, n]) => (
              <div key={name} className="grid grid-cols-[6.2em_1fr_1.4em] items-center gap-2 text-[13px] leading-[1.9]">
                <LocaleLink href={tagHref(name)} className="truncate hover:text-link">{name}</LocaleLink>
                <span className="h-[9px] bg-foreground" style={{ width: `${(n / maxTag) * 100}%` }} />
                <span className="text-right text-muted-foreground">{n}</span>
              </div>
            ))}
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">{t('insp.sources')}</h3>
            <ol className="m-0 list-none p-0 text-[13px]">
              {sources.slice(0, 4).map(([name, n]) => (
                <li key={name} className="flex justify-between gap-2 leading-[1.9]">
                  <span className="truncate">{name}</span>
                  <small className="text-muted-foreground">{n}</small>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">{t('insp.videoAndText')}</h3>
            <div className="mb-1.5 flex h-[9px]">
              <span className="bg-foreground" style={{ width: `${(video / total) * 100}%` }} />
              <span className="bg-[#bdbdbd]" style={{ width: `${(text / total) * 100}%` }} />
            </div>
            <div className="flex justify-between text-[13px]">
              <span>{t('insp.videoCount', { count: video })}</span>
              <span>{t('insp.textCount', { count: text })}</span>
            </div>
          </div>
        </section>
      )}

      {tag && (
        <p className="mt-6 text-sm">
          {t('insp.onlyTag', { tag })} <LocaleLink href="/inspirations" className={textBtn}>{t('insp.showAll')}</LocaleLink>
        </p>
      )}

      {items.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">{t('insp.none')}</p>
      ) : (
        months.map((m) => (
          <section key={m.key}>
            <h2 className="mb-1 mt-9 border-b border-border pb-0.5 text-[15px] font-bold">
              {formatYearMonth(locale, Number(m.key.slice(0, 4)), Number(m.key.slice(5)))}
            </h2>
            {m.items.map((item) => (
              <Row
                key={item.id}
                item={item}
                isAdmin={isAdmin}
                busy={busy}
                onEdit={() => setEditing(item)}
                onDelete={() => remove(item)}
              />
            ))}
          </section>
        ))
      )}
    </div>
  )
}
