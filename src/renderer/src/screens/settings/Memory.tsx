// «Lo que Aula recuerda de ti»: los recuerdos por secciones, con buscar, corregir, olvidar, pausar, exportar y borrar todo.
// El interruptor general es Ajustes → Datos → Memoria (settings.data.memory).
// Desde un dispositivo: lo mismo menos exportar (guarda un archivo en el Mac) y borrarlo todo, que se hacen en el Mac.
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion } from 'motion/react'
import { Button, ConfirmDialog, Icon, IconButton, Menu, Section, Select, Switch, Spinner, TextField, toast, cx } from '@renderer/design'
import { api } from '@renderer/lib/api'
import { settingsElsewhere } from '@renderer/lib/device'
import { fmtDate } from '@renderer/lib/format'
import { foldPlain } from '@engine/assistant/fold'
import type { PackSummary } from '@shared/schema'
import type { MemoryKindName, MemoryLayer, MemoryRecordView, MemorySelection, MemoryStatus, MemoryWindow } from '@shared/ipc/memory'

const GROUPS: MemoryRecordView['group'][] = ['about', 'learning', 'exams', 'progress', 'other']

const layers = ['all', 'focus', 'course', 'profile'] as const
const kinds: MemoryKindName[] = ['other', 'learning', 'preference', 'goal', 'difficulty', 'strength', 'exam', 'schedule']

export function MemorySection() {
  const { t } = useTranslation('settings')
  const [status, setStatus] = useState<MemoryStatus | null>(null)
  const [items, setItems] = useState<MemoryRecordView[] | null>(null)
  const [query, setQuery] = useState('')
  const [courses, setCourses] = useState<PackSummary[]>([])
  const [layer, setLayer] = useState<MemoryLayer | 'all'>('all')
  const [scope, setScope] = useState('')
  const [previewScope, setPreviewScope] = useState('')
  const [kind, setKind] = useState<MemoryKindName>('other')
  const [duration, setDuration] = useState<MemoryWindow | 'saved'>('saved')
  const [preview, setPreview] = useState(false)
  const [selection, setSelection] = useState<MemorySelection[]>([])
  const [waiting, setWaiting] = useState(false)
  const [previewError, setPreviewError] = useState(false)
  const [remove, setRemove] = useState<MemoryRecordView | null>(null)
  const [adding, setAdding] = useState('')
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const load = async () => {
    try {
      const [s, list] = await Promise.all([api.invoke('memory.status'), api.invoke('memory.list', {})])
      setStatus(s)
      setItems(list)
    } catch {
      setItems([])
    }
  }
  useEffect(() => {
    void load()
    void api.invoke('courses.list').then(setCourses).catch(() => {})
    return api.on('memory.changed', () => void load())
  }, [])

  // Si el panel sigue abierto, retirar las prioridades que caduquen y actualizar el estado de la pausa.
  useEffect(() => {
    const dates = [...(items ?? []).map(item => item.expiresAt), status?.pausedUntil]
      .map(value => value ? Date.parse(value) : NaN).filter(Number.isFinite)
    if (!dates.length) return
    const delay = Math.min(...dates) - Date.now()
    const timer = setTimeout(() => void load(), delay < 0 ? 60_000 : Math.min(delay + 100, 2_147_483_647))
    return () => clearTimeout(timer)
  }, [items, status?.pausedUntil])

  const disabled = status?.enabled === false
  useEffect(() => {
    setSelection([])
    setPreviewError(false)
    if (!preview || disabled || !query.trim()) { setWaiting(false); return }
    let cancelled = false
    setWaiting(true)
    const timer = setTimeout(() => {
      void api.invoke('memory.preview', { query: query.trim(), courseID: previewScope || undefined }).then(result => {
        if (!cancelled) setSelection(result)
      }).catch(() => { if (!cancelled) setPreviewError(true) }).finally(() => {
        if (!cancelled) setWaiting(false)
      })
    }, 220)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [preview, disabled, query, previewScope, items])

  const shown = useMemo(() => {
    const words = foldPlain(query).split(/\s+/).filter(Boolean)
    return (items ?? []).filter(m => {
      if (m.status !== 'active') return false
      if (preview) return selection.some(r => r.id === m.id)
      if (layer !== 'all' && m.layer !== layer) return false
      const haystack = foldPlain([m.text, m.courseTitle, t(`memory.groups.${m.group}`), t(`memory.sources.${m.source}`)].join(' '))
      return words.every(w => haystack.includes(w))
    })
  }, [items, query, preview, selection, layer, t])

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try {
      await fn()
      if (ok) toast.success(ok)
      await load()
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  const paused = !!status?.pausedUntil
  const [saving, setSaving] = useState(false)
  const options = [{ value: '', label: t('memory.global') }, ...courses.map(c => ({ value: c.id, label: c.title }))]
  const add = async () => {
    if (disabled || !adding.trim() || saving) return
    setSaving(true)
    await run(async () => {
      const saved = await api.invoke('memory.add', {
        text: adding.trim(), kind, courseID: scope || undefined, window: duration === 'saved' ? undefined : duration
      })
      setAdding('')
      setLayer(current => current === 'all' ? current : saved.layer)
      setQuery('')
    })
    setSaving(false)
  }
  const remote = api.remote
  // apagada: se enciende en Privacidad y datos, aquí (la ventana o el propietario de un servidor), en el Mac o desde un
  // dispositivo propietario (la consola del servidor no cambia ajustes)
  const elsewhere = settingsElsewhere(api.role)
  const offKey = elsewhere === 'mac'
    ? (api.host === 'windows' ? 'memory.offRemoteWin' : api.host === 'linux' ? 'memory.offRemoteLinux' : 'memory.offRemote')
    : elsewhere === 'owner'
      ? 'memory.offServer'
      : 'memory.off'
  const bodyKey = remote
    ? (api.server ? 'memory.bodyServer' : api.host === 'windows' ? 'memory.bodyRemoteWin' : api.host === 'linux' ? 'memory.bodyRemoteLinux' : 'memory.bodyRemote')
    : 'memory.body'
  return (
    <Section
      title={t('memory.title')}
      rule={false}
      // sin recuerdos no se dice «0»: lo cuenta el texto de la lista vacía
      detail={disabled ? t(offKey) : paused ? t('memory.paused') : status?.active ? t('memory.count', { count: status.active }) : undefined}
      action={
        <Menu
          trigger={(open) => (
            <IconButton label={t('memory.more')} onClick={open}>
              <Icon name="more" size={16} />
            </IconButton>
          )}
          items={[
            paused
              ? { label: t('memory.resume'), icon: <Icon name="play" size={15} />, onSelect: () => void run(() => api.invoke('memory.pause', { until: null })) }
              : { label: t('memory.pauseDay'), icon: <Icon name="pause" size={15} />, onSelect: () => void run(() => api.invoke('memory.pause', { until: new Date(Date.now() + 86400000).toISOString() })) },
            ...(remote
              ? []
              : [
                  { label: t('memory.export'), icon: <Icon name="download" size={15} />, onSelect: () => void exportMemory() },
                  { label: t('memory.clear'), icon: <Icon name="trash" size={15} />, danger: true, separatorBefore: true, onSelect: () => setConfirmClear(true) }
                ])
          ]}
        />
      }
    >
      <p className="t-ui text-text3 mb-3">{t(bodyKey)}</p>
      {(!remote || api.owner) && status && <div className="flex items-center gap-3 mb-4">
        <div className="min-w-0 flex-1">
          <div className="t-callout text-text">{t('memory.personalize')}</div>
          <p className="t-caption text-text3">{t('memory.personalizeHint')}</p>
        </div>
        <Switch checked={status.personalizeCourses} disabled={disabled} label={t('memory.personalize')}
          onChange={enabled => void run(() => api.invoke('memory.personalizeCourses', { enabled }))} />
      </div>}
      <div data-memory-panel className="mb-3 flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
          {layers.map(item => {
            const count = items?.filter(m => item === 'all' || m.layer === item).length ?? 0
            return <button type="button" key={item} aria-pressed={!preview && layer === item}
              onClick={() => { if (preview) setQuery(''); setPreview(false); setLayer(item); setEditing(null) }}
              className={cx('t-footnote rounded-full px-2.5 py-1.5 transition-colors', !preview && layer === item ? 'bg-selected font-semibold text-text' : 'text-text2 hover:bg-fill1')}>
              {t(`memory.layers.${item}`)} <span className="tabular-nums text-text3">{count}</span>
            </button>
          })}
          {!disabled && <button type="button" aria-pressed={preview} onClick={() => { setPreview(!preview); setQuery(''); setEditing(null) }}
            className={cx('ml-auto rounded-full px-2.5 py-1.5 t-footnote font-medium', preview ? 'bg-accent-wash text-accent-text' : 'text-text2 hover:bg-fill1')}>
            {t('memory.preview')}
          </button>}
        </div>
        {preview && <div className="flex flex-wrap items-center gap-2">
          <p className="t-footnote text-text2 flex-1 min-w-40">{t('memory.previewHint')}</p>
          <Select aria-label={t('memory.previewCourse')} value={previewScope} onChange={setPreviewScope} options={[{ value: '', label: t('memory.generalChat') }, ...options.slice(1)]} className="max-w-full sm:max-w-60" />
        </div>}
        {!preview && layer !== 'all' && <p className="t-footnote text-text3">{t(`memory.aboutLayer.${layer}`)}</p>}
        {(preview || !!items?.length || query) && <TextField value={query} onChange={e => setQuery(e.target.value)} maxLength={2000}
          placeholder={preview ? t('memory.question') : t('memory.search')} aria-label={preview ? t('memory.question') : t('memory.search')}
          icon={<Icon name="search" size={15} />} autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" />}
      </div>
      <div className="max-h-[420px] overflow-y-auto -mx-2 px-2">
        {items == null || waiting ? (
          <div className="grid place-items-center py-8">
            <Spinner size={16} />
          </div>
        ) : shown.length === 0 ? (
          <p className="t-body text-text2 py-4">{preview ? (previewError ? t('memory.previewError') : query.trim() ? t('memory.noMatch') : t('memory.tryQuestion')) : query || layer !== 'all' ? t('memory.noMatch') : t('memory.empty')}</p>
        ) : (
          GROUPS.map((g) => {
            const list = shown.filter((m) => m.group === g)
            if (!list.length) return null
            return (
              <div key={g} className="mb-4">
                <div className="t-footnote font-semibold text-text3 mb-1.5">{t(`memory.groups.${g}`)}</div>
                <div className="grid grid-cols-1 gap-1.5 [&>*]:min-w-0">
                  <AnimatePresence initial={false}>
                    {list.map((m) => (
                      <motion.div key={m.id} layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="group/mem rounded-[12px] bg-sunken px-3 py-2.5">
                        {editing?.id === m.id ? (
                          <div className="flex gap-2">
                            <TextField value={editing.text} onChange={(e) => setEditing({ id: m.id, text: e.target.value })} autoFocus className="flex-1" onKeyDown={(e) => e.key === 'Enter' && void run(() => api.invoke('memory.edit', { id: m.id, text: editing.text }).then(() => setEditing(null)))} />
                            <Button size="sm" variant="primary" onClick={() => void run(() => api.invoke('memory.edit', { id: m.id, text: editing.text }).then(() => setEditing(null)))}>
                              {t('memory.save')}
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-start gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="t-callout text-text [overflow-wrap:anywhere]">{m.text}</div>
                              <div className="t-caption text-text3 mt-0.5">
                                {[m.courseTitle || t(`memory.layers.${m.layer}`), t(`memory.sources.${m.source}`),
                                  m.expiresAt ? t('memory.until', { date: fmtDate(m.expiresAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }) : fmtDate(m.updatedAt, { day: 'numeric', month: 'short' }),
                                  m.lastUsedAt && t('memory.used', { date: fmtDate(m.lastUsedAt, { day: 'numeric', month: 'short' }) })].filter(Boolean).join(' · ')}
                                {preview && <span className="block text-accent-text mt-1">{t(`memory.reasons.${selection.find(r => r.id === m.id)?.reason}`)}</span>}
                              </div>
                            </div>
                            {/* en una pantalla táctil no hay «pasar por encima»: los botones se ven siempre */}
                            <div className={cx('flex gap-0.5 transition-opacity', !remote && 'opacity-0 group-hover/mem:opacity-100 focus-within:opacity-100')}>
                              <IconButton size="sm" label={t('memory.edit')} onClick={() => setEditing({ id: m.id, text: m.text })}>
                                <Icon name="edit" size={14} />
                              </IconButton>
                              <IconButton size="sm" label={t('memory.forget')} onClick={() => setRemove(m)}>
                                <Icon name="trash" size={14} />
                              </IconButton>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )
          })
        )}
      </div>
      {!preview && <div className="mt-3 border-t-[0.5px] border-line-soft pt-3">
        <div className="flex gap-2">
          <TextField value={adding} onChange={e => setAdding(e.target.value)} maxLength={400} disabled={disabled || saving}
            aria-label={t('memory.addPlaceholder')} placeholder={t('memory.addPlaceholder')} className="flex-1 min-w-0"
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) void add() }} />
          <Button disabled={!adding.trim() || disabled || saving} loading={saving} onClick={() => void add()}>{t('memory.add')}</Button>
        </div>
        <div data-memory-controls className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Select label={t('memory.scope')} value={scope} onChange={setScope} options={options} className="min-w-0" />
          <Select label={t('memory.duration')} value={duration} onChange={setDuration}
            options={(['saved', 'day', 'week'] as const).map(value => ({ value, label: t(`memory.windows.${value}`) }))} />
          <Select label={t('memory.type')} value={kind} onChange={setKind}
            options={kinds.map(value => ({ value, label: t(`memory.kinds.${value}`) }))} />
        </div>
        <p className="mt-2 t-caption text-text3">{duration === 'saved' ? t('memory.privacy') : t('memory.focusHint')}</p>
      </div>}
      <ConfirmDialog open={!!remove} onClose={() => setRemove(null)} danger title={t('memory.forgetTitle')}
        description={remove?.text ?? ''} confirmLabel={t('memory.forget')} cancelLabel={t('common:actions.cancel')}
        onConfirm={() => { if (remove) void run(() => api.invoke('memory.forget', { ids: [remove.id] }), t('memory.forgotten')); setRemove(null) }} />
      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => void run(() => api.invoke('memory.clear'), t('memory.cleared'))}
        danger
        title={t('memory.clearTitle')}
        description={t('memory.clearBody')}
        confirmLabel={t('memory.clear')}
        cancelLabel={t('common:actions.cancel')}
      />
    </Section>
  )

  async function exportMemory() {
    try {
      const { fileName, json } = await api.invoke('memory.export')
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    } catch (e) {
      toast.error((e as Error).message)
    }
  }
}
