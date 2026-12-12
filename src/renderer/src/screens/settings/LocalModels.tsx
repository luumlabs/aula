import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Icon, ProgressBar, SegmentedTabs, Spinner, TextField, cx, toast } from '@renderer/design'
import { api } from '@renderer/lib/api'
import { ggufDownloadBytes, supportsOllamaQwen4, type LocalCatalog, type LocalCatalogEntry, type LocalProgressEvent, type LocalServerReport } from '@shared/agents'
import { available, modelGroups, type LocalPriority } from '@shared/agents/modelChoice'

export function fmtBytes(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} GB`
  if (n >= 1e6) return `${Math.round(n / 1e6)} MB`
  return `${Math.round(n / 1e3)} kB`
}

function memory(bytes: number): string {
  return Number((bytes / 2 ** 30).toFixed(1)) + ' GiB'
}

export function variantName(entry: LocalCatalogEntry): string {
  const { name, gguf } = entry.card
  return gguf && !name.includes(gguf.quantization) ? name + ' · ' + gguf.quantization : name
}

type Choose = (provider: string, model: string) => Promise<void>

/** Un solo estado de descarga para el acceso rápido y el comparador, incluso al cerrar y abrir la lista. */
export function useLocalModels(enabled: boolean, choose: Choose, onChanged: () => void) {
  const { t } = useTranslation('settings')
  const [catalog, setCatalog] = useState<LocalCatalog>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [progress, setProgress] = useState<LocalProgressEvent>()
  const [open, setOpen] = useState(false)
  const latest = useRef(0)
  const canManage = enabled && (!api.remote || api.manageAI)
  const refresh = async () => {
    if (!canManage) return
    const id = ++latest.current
    try {
      const result = await api.invoke('local.catalog')
      if (id === latest.current) {
        setCatalog(result)
        setError('')
      }
    } catch (e) {
      if (id === latest.current) setError((e as Error).message)
    }
  }
  useEffect(() => {
    if (!canManage) return
    void refresh()
    const off = api.on('local.progress', (p) => {
      setProgress(p.state === 'running' ? p : undefined)
      if (p.state !== 'running') void refresh()
    })
    return () => { latest.current++; off() }
  }, [canManage])

  const useModel = async (entry: LocalCatalogEntry, ollama = false) => {
    if (!canManage) return
    const modelId = entry.card.id
    const download = ollama || !entry.installed
    setBusy(ollama ? 'ollama:' + modelId : modelId)
    try {
      const id = ollama ? await api.invoke('local.downloadOllama', { modelId })
        : entry.installed ? modelId : (await api.invoke('local.download', { modelId })).alias
      await choose(ollama ? 'ollama' : 'aula-local', id)
    } catch (e) {
      if ((e as { code?: string }).code !== 'cancelled') toast.error(t('ai.localFailed'), (e as Error).message)
    } finally {
      if (download) void refresh()
      setBusy('')
    }
  }
  const remove = async (modelId: string) => {
    if (!canManage) return
    setBusy('rm:' + modelId)
    try {
      await api.invoke('local.delete', { modelId })
      toast.success(t('ai.localCatalog.deleted'))
      await refresh()
      onChanged()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy('')
    }
  }
  const recommended = catalog?.entries.find((e) => e.card.id === catalog.recommended[0])
  return { open, toggle: () => { if (!open) void refresh(); setOpen(!open) }, catalog, recommended, error, busy, progress, useModel, remove, refresh, choose }
}

type LocalModels = ReturnType<typeof useLocalModels>

export function LocalCatalogDrawer({ local, ollama }: { local: LocalModels; ollama?: LocalServerReport }) {
  const { t } = useTranslation('settings')
  const { catalog, progress, open, error } = local
  const [query, setQuery] = useState('')
  const [priority, setPriority] = useState<LocalPriority>('balanced')
  const [showAll, setShowAll] = useState(false)
  const [expanded, setExpanded] = useState<string[]>([])
  const hardware = catalog?.hardware
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const terms = query.trim().split(/\s+/).map(normalize)
  const groups = modelGroups((catalog?.entries ?? []).filter((e) => {
    const label = normalize([variantName(e), e.card.publisher, e.card.id].join(' '))
    return terms.every((word) => label.includes(word))
  }), priority)
  const compatible = groups.filter((group) => group.some((e) => available(e) || e.installed || e.downloading))
  const all = showAll || !!query.trim() || !compatible.length
  const first = groups[0]?.[0]
  const top = first && available(first) ? first : undefined
  const alternative = !top && query.trim() ? local.recommended : undefined
  const isolatedGPU = hardware?.gpu?.vramBytes
  const running = catalog?.entries.find((e) => e.downloading)
  const active = progress?.modelId ?? running?.card.id
  const current = catalog?.entries.find((e) => active === e.card.id || active === 'ollama:' + e.card.id)
  const device = hardware?.backend === 'metal' ? 'Metal' : hardware?.backend === 'vulkan' ? 'Vulkan' : 'CPU'
  return (
    <div className="px-1">
      <button type="button" className="flex w-full items-center gap-1.5 t-ui text-text2 hover:text-text py-1" aria-expanded={open} onClick={local.toggle}>
        <Icon name="layers" size={13} className="text-text3" />
        <span className="flex-1 text-left">{t('ai.localCatalog.manage')}</span>
        <Icon name="chevron-down" size={13} className={cx('text-text3 transition-transform', open && 'rotate-180')} />
      </button>
      {active && (
        <div className="rounded-[12px] bg-sunken p-3 my-2">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="min-w-0">
              <div className="t-ui font-medium">{current && variantName(current)}</div>
              <div className="t-caption text-text2">{progress
                ? t(`ai.localPhase.${progress.phase}`, { percent: Math.round(progress.fraction * 100) })
                : t('ai.localCatalog.downloading')}</div>
            </div>
            <Button size="sm" variant="plain" onClick={() => void api.invoke('local.cancel', { modelId: active }).catch((e: Error) => toast.error(e.message))}>
              {t('ai.localCancel')}
            </Button>
          </div>
          {progress && <ProgressBar value={progress.fraction} height={5} label={t('ai.localModel')} />}
          {progress && progress.bytesTotal > 0 && <div className="t-caption text-text3 mt-1.5 tabular">{fmtBytes(progress.bytesDone)} / {fmtBytes(progress.bytesTotal)}</div>}
        </div>
      )}
      {open && <div data-testid="local-guide" className="mt-2 flex flex-col gap-2.5">
        {error && <div role="alert" className="t-ui text-danger">{error}
          <Button size="sm" variant="plain" onClick={() => void local.refresh()}>{t('ai.localCatalog.refresh')}</Button>
        </div>}
        {!hardware && !error && <div className="grid place-items-center py-3 text-text3"><Spinner size={15} /></div>}
        {hardware && <>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="t-callout font-medium">{hardware.chip} · {memory(hardware.memoryBytes)} {hardware.isAppleSilicon ? t('ai.localCatalog.unified') : 'RAM'}</div>
              <div className="t-footnote text-text2 tabular">
                {[isolatedGPU && hardware.gpu?.name, isolatedGPU && memory(isolatedGPU) + ' VRAM', 'Aula · ' + device,
                  hardware.freeDiskBytes !== undefined && t('ai.localCatalog.free', { size: fmtBytes(hardware.freeDiskBytes) })].filter(Boolean).join(' · ')}
              </div>
            </div>
            <Button size="sm" variant="plain" aria-label={t('ai.localCatalog.refresh')} icon={<Icon name="refresh" size={13} />} onClick={() => void local.refresh()} />
          </div>
          {hardware.backend === 'cpu' && <p className="t-ui text-text2">{t(isolatedGPU && hardware.arch === 'x64' ? 'ai.localCatalog.noVulkan' : 'ai.localCatalog.cpu')}</p>}
          <SegmentedTabs<LocalPriority> size="sm" fill value={priority} onChange={setPriority}
            items={(['balanced', 'light', 'precision'] as const).map((id) => ({ id, label: t(`ai.localCatalog.priority.${id}`) }))} />
          <p className="t-footnote text-text2">{t(`ai.localCatalog.hint.${priority}`)}</p>
          <TextField type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            icon={<Icon name="search" size={14} />} aria-label={t('ai.localCatalog.search')} placeholder={t('ai.localCatalog.search')} />
          {!groups.length && <p className="t-ui text-text2 py-2">{t('ai.localCatalog.empty')}</p>}
          {alternative && <button type="button" className="t-ui text-left text-accent-text font-medium hover:underline"
            onClick={() => setQuery(variantName(alternative).replace(' · ', ' '))}>
            {t('ai.localCatalog.alternative', { model: variantName(alternative) })}
          </button>}
          {(all ? groups : compatible).map((group) => {
            const main = group[0]
            const id = main.card.family ?? main.card.id
            const expandedGroup = expanded.includes(id)
            const visible = expandedGroup ? group : group.filter((e) => e === main || e.installed)
            const hidden = group.filter((e) => e !== main && !e.installed).length
            return (
              <div key={id} className={cx('rounded-[14px] border-[0.5px] px-3', top === main ? 'bg-accent-wash border-accent-line' : 'bg-sunken/70 border-line-soft')}>
                {visible.map((entry) => <VariantRow key={entry.card.id} entry={entry} top={entry === top} local={local} ollama={ollama} active={active} />)}
                {hidden > 0 && <button type="button" aria-expanded={expandedGroup}
                  className="w-full flex items-center gap-1 t-footnote font-medium text-accent-text pb-2.5"
                  onClick={() => setExpanded(expandedGroup ? expanded.filter((x) => x !== id) : [...expanded, id])}>
                  <Icon name="chevron-down" size={12} className={cx('transition-transform', expandedGroup && 'rotate-180')} />
                  {expandedGroup ? t('ai.localCatalog.collapse') : t('ai.localCatalog.compare', { count: group.length })}
                </button>}
              </div>
            )
          })}
          {!query.trim() && compatible.length > 0 && compatible.length !== groups.length && (
            <Button size="sm" variant="plain" onClick={() => setShowAll(!showAll)}>
              {t(showAll ? 'ai.localCatalog.hideUnavailable' : 'ai.localCatalog.showUnavailable', { count: groups.length - compatible.length })}
            </Button>
          )}
        </>}
      </div>}
    </div>
  )
}

function VariantRow({ entry, top, local, ollama, active }: {
  entry: LocalCatalogEntry; top: boolean; local: LocalModels; ollama?: LocalServerReport; active?: string
}) {
  const { t } = useTranslation('settings')
  const { card, fit, installed, remainingBytes, ollamaFit } = entry
  const blocked = !available(entry)
  const total = card.gguf ? ggufDownloadBytes(card.gguf) : 0
  const resumed = !installed && remainingBytes < total
  const quant = card.gguf?.quantization
  const quality = card.family && quant ? t(`ai.localCatalog.quality.${quant}`, { defaultValue: quant }) : undefined
  const device = fit.device === 'gpu' ? 'VRAM' : fit.device === 'unified' ? 'RAM' : 'RAM · CPU'
  const meta = [quality, card.capabilities.includes('vision') && t('ai.localCatalog.vision'),
    installed ? t('ai.localCatalog.downloaded') : resumed ? t('ai.localCatalog.remaining', { size: fmtBytes(remainingBytes) }) : fmtBytes(total)]
  const reason = entry.downloadProblem ?? (fit.level === 'tooBig' ? t('ai.localCatalog.tooBig', {
    missing: memory(fit.memoryBytes - fit.budgetBytes)
  }) : !fit.diskOK && !installed ? t('ai.localCatalog.diskFull') : t(`ai.localCatalog.reason.${fit.reason}`))
  const busy = !!local.busy || !!active
  const tagInstalled = ollama?.models.some((model) => model.id.toLowerCase() === card.ollamaTag?.toLowerCase())
  const canOllama = ollama && !ollama.needsKey && card.ollamaTag && !!card.ollamaBytes && ollamaFit
    && ollamaFit.level !== 'tooBig' && (tagInstalled || ollamaFit.diskOK)
    && (card.family !== 'qwen4-35b-a3b' || supportsOllamaQwen4(ollama.version ?? ''))
  return (
    <div data-testid={'local-model-' + card.id} className="py-2.5 border-t-[0.5px] first:border-0 border-line-soft">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-auto">
          {top && <div className="t-caption text-accent-text font-semibold mb-0.5">
            {t(fit.device === 'cpu' ? 'ai.localCatalog.cpuOption' : 'ai.localCatalog.pick')}
          </div>}
          <div className="t-callout font-medium break-words">{variantName(entry)}</div>
          <div className="t-footnote text-text2 tabular">{meta.filter(Boolean).join(' · ')}</div>
        </div>
        {installed ? (
          <div className="flex gap-1">
            <Button size="sm" variant="secondary" disabled={busy || blocked} loading={local.busy === card.id} onClick={() => void local.useModel(entry)}>{t('ai.localCatalog.use')}</Button>
            <Button size="sm" variant="plain" disabled={busy} loading={local.busy === 'rm:' + card.id} icon={<Icon name="trash" size={13} />}
              aria-label={t('ai.localCatalog.delete') + ' ' + variantName(entry)} onClick={() => void local.remove(card.id)} />
          </div>
        ) : !blocked && active !== card.id && (
          <Button size="sm" variant={top ? 'primary' : 'secondary'} disabled={busy} loading={local.busy === card.id}
            icon={<Icon name="download" size={12} />} onClick={() => void local.useModel(entry)}>
            {t(resumed ? 'ai.localCatalog.resume' : 'ai.localDownload')}
          </Button>
        )}
      </div>
      {top && <div className="h-1.5 rounded-full bg-fill2 mt-2.5 overflow-hidden" aria-hidden>
        <div className="h-full bg-accent rounded-full" style={{ width: Math.min(100, fit.memoryBytes / Math.max(fit.budgetBytes, 1) * 100) + '%' }} />
      </div>}
      <div className="mt-1 t-footnote tabular text-text2">
        {t('ai.localCatalog.usage', { memory: memory(fit.memoryBytes), budget: memory(fit.budgetBytes), device })}
        {' · '}{t('ai.models.context', { k: Math.round(fit.contextTokens / 1024) })}
        {fit.tokensPerSecond && !blocked && <> · ≈{Math.max(1, Math.round(fit.tokensPerSecond))} tokens/s</>}
      </div>
      {(top || blocked || fit.level === 'tight' || fit.reason === 'slow') &&
        <div className={cx('t-footnote mt-1', blocked ? 'text-danger' : 'text-text2')}>{reason}</div>}
      {canOllama && <Button size="sm" variant="plain" disabled={busy} loading={local.busy === 'ollama:' + card.id}
        onClick={() => tagInstalled ? void local.choose('ollama', card.ollamaTag!) : void local.useModel(entry, true)}>
        {tagInstalled ? t('ai.localCatalog.installedOllama') : t('ai.localCatalog.useOllama') + ' · ' + fmtBytes(card.ollamaBytes!)}
      </Button>}
    </div>
  )
}
