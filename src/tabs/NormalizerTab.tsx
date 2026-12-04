import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Braces,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  Filter,
  Globe2,
  Info,
  Layers,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react'
import { cn } from '../lib/cn'
import { sha256Hex, randomId } from '../lib/checksum'
import { EXPORT_PRESETS } from '../lib/data'
import { downloadText, num, pct, shortDate, trunctuateChecksum, usd } from '../lib/format'
import { analyzeExport, delimiterName, lineCount, sourceDateConvention } from '../lib/normalizer'
import type {
  AuditCategory,
  ConfidentialityTier,
  ExportPreset,
  Notify,
  NormalizationRun,
  NormalizedRecord,
  PresetKey,
} from '../lib/types'
import { Badge, Button, CardHeading, INPUT_CLASS, LABEL_CLASS, MetricCard, PANEL } from '../components/ui'

type SortKey =
  | 'id'
  | 'businessUnit'
  | 'region'
  | 'workstream'
  | 'period'
  | 'revenueUSD'
  | 'costUSD'
  | 'marginUSD'
  | 'status'

interface NormalizerTabProps {
  onPublish: (run: NormalizationRun) => void
  onOpenDataRoom: () => void
  notify: Notify
}

const PRESET_ICONS: Record<PresetKey, typeof Globe2> = {
  dach: Globe2,
  us: Building2,
  custom: FileSpreadsheet,
}

const CATEGORY_LABEL: Record<AuditCategory, string> = {
  structure: 'Structure',
  duplicates: 'Dedupe',
  dates: 'Dates',
  currency: 'Currency',
  geography: 'Geography',
  validation: 'Validation',
  model: 'Data model',
}

const SEVERITY_DOT: Record<string, string> = {
  info: 'bg-steel',
  warning: 'bg-amber-500',
  critical: 'bg-rose-500',
}

function clampFx(value: number): number {
  if (!Number.isFinite(value)) return 1.08
  return Math.min(3, Math.max(0.5, value))
}

function assembleRun(
  text: string,
  preset: ExportPreset,
  fxRate: number,
  confidentiality: ConfidentialityTier,
): NormalizationRun {
  const analysis = analyzeExport(text, {
    localeHint: preset.localeHint,
    currencyHint: preset.currencyHint,
    fxRate,
    sourceSystem: preset.sourceSystem,
  })

  return {
    id: randomId('run'),
    presetKey: preset.key,
    presetName: preset.name,
    sourceSystem: preset.sourceSystem,
    inputCurrency: analysis.inputCurrency,
    fxRate,
    confidentiality,
    records: analysis.records,
    audit: analysis.audit,
    stats: analysis.stats,
    cleanedCsv: analysis.cleanedCsv,
    cleanedJson: analysis.cleanedJson,
    createdAt: new Date().toISOString(),
    delimiter: analysis.delimiter,
    checksum: undefined,
    published: false,
  }
}

function AuditIcon({ category }: { category: AuditCategory }) {
  const className = 'h-3.5 w-3.5'
  switch (category) {
    case 'structure':
      return <Layers className={className} />
    case 'duplicates':
      return <Copy className={className} />
    case 'dates':
      return <CalendarDays className={className} />
    case 'currency':
      return <CircleDollarSign className={className} />
    case 'geography':
      return <Globe2 className={className} />
    case 'validation':
      return <ShieldAlert className={className} />
    default:
      return <Database className={className} />
  }
}

function statusTone(status: string): 'emerald' | 'amber' | 'slate' {
  if (status === 'Active') return 'emerald'
  if (status === 'Review' || status === 'Pending' || status === 'On Hold') return 'amber'
  return 'slate'
}

export function NormalizerTab({ onPublish, onOpenDataRoom, notify }: NormalizerTabProps) {
  const [presetKey, setPresetKey] = useState<PresetKey>('dach')
  const preset = EXPORT_PRESETS.find((item) => item.key === presetKey) ?? EXPORT_PRESETS[0]
  const [sourceText, setSourceText] = useState(preset.text)
  const [fxInput, setFxInput] = useState('1.0800')
  const [confidentiality, setConfidentiality] = useState<ConfidentialityTier>('Board Restricted')
  const [run, setRun] = useState<NormalizationRun | null>(() => {
    try {
      return assembleRun(EXPORT_PRESETS[0].text, EXPORT_PRESETS[0], 1.08, 'Board Restricted')
    } catch {
      return null
    }
  })
  const [dirty, setDirty] = useState(false)
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [regionFilter, setRegionFilter] = useState('all')
  const [unitFilter, setUnitFilter] = useState('all')
  const [sortKey, setSortKey] = useState<SortKey>('period')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')

  const effectiveFx = clampFx(Number(fxInput))

  const regions = useMemo(() => {
    if (!run) return []
    return Array.from(new Set(run.records.map((record) => record.region))).sort()
  }, [run])

  const businessUnits = useMemo(() => {
    if (!run) return []
    return Array.from(new Set(run.records.map((record) => record.businessUnit))).sort()
  }, [run])

  const filteredRecords = useMemo(() => {
    if (!run) return []
    const normalizedQuery = query.trim().toLowerCase()
    const rows = run.records.filter((record) => {
      const matchesQuery =
        !normalizedQuery ||
        [
          record.id,
          record.businessUnit,
          record.region,
          record.workstream,
          record.period,
          record.status,
        ]
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery)
      const matchesRegion = regionFilter === 'all' || record.region === regionFilter
      const matchesUnit = unitFilter === 'all' || record.businessUnit === unitFilter
      return matchesQuery && matchesRegion && matchesUnit
    })

    return rows.sort((left, right) => {
      const leftValue = left[sortKey]
      const rightValue = right[sortKey]
      let comparison = 0
      if (typeof leftValue === 'number' && typeof rightValue === 'number') {
        comparison = leftValue - rightValue
      } else {
        comparison = String(leftValue).localeCompare(String(rightValue))
      }
      return sortDirection === 'asc' ? comparison : -comparison
    })
  }, [run, query, regionFilter, unitFilter, sortKey, sortDirection])

  const filteredTotals = useMemo(
    () =>
      filteredRecords.reduce(
        (accumulator, record) => {
          accumulator.revenue += record.revenueUSD
          accumulator.cost += record.costUSD
          accumulator.margin += record.marginUSD
          return accumulator
        },
        { revenue: 0, cost: 0, margin: 0 },
      ),
    [filteredRecords],
  )

  const totals = useMemo(() => {
    if (!run) return { revenue: 0, cost: 0, margin: 0, marginPct: 0 }
    const aggregate = run.records.reduce(
      (accumulator, record) => {
        accumulator.revenue += record.revenueUSD
        accumulator.cost += record.costUSD
        accumulator.margin += record.marginUSD
        return accumulator
      },
      { revenue: 0, cost: 0, margin: 0 },
    )
    return {
      ...aggregate,
      marginPct: aggregate.revenue !== 0 ? (aggregate.margin / aggregate.revenue) * 100 : 0,
    }
  }, [run])

  const hasFilters = query.trim().length > 0 || regionFilter !== 'all' || unitFilter !== 'all'
  const sortedHeader = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 text-slate-300" />
    return sortDirection === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-steel" />
    ) : (
      <ArrowDown className="h-3 w-3 text-steel" />
    )
  }

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection(key === 'businessUnit' || key === 'region' || key === 'workstream' || key === 'status' ? 'asc' : 'desc')
    }
  }

  const resetFilters = () => {
    setQuery('')
    setRegionFilter('all')
    setUnitFilter('all')
  }

  const handlePresetSelect = (nextKey: PresetKey) => {
    const nextPreset = EXPORT_PRESETS.find((item) => item.key === nextKey)
    if (!nextPreset) return
    setPresetKey(nextKey)
    setSourceText(nextPreset.text)
    setError(null)
    setDirty(false)
    try {
      const nextRun = assembleRun(nextPreset.text, nextPreset, effectiveFx, confidentiality)
      setRun(nextRun)
    } catch {
      setRun(null)
    }
    resetFilters()
  }

  const handleRestore = () => {
    setSourceText(preset.text)
    setDirty(false)
    setError(null)
    try {
      const nextRun = assembleRun(preset.text, preset, effectiveFx, confidentiality)
      setRun(nextRun)
      notify('Preset payload restored', `${preset.name} is ready for a new normalization run.`, 'info')
    } catch {
      setRun(null)
    }
  }

  const handleNormalize = async () => {
    setError(null)
    setIsRunning(true)
    try {
      const nextRun = assembleRun(sourceText, preset, effectiveFx, confidentiality)
      const checksum = await sha256Hex(nextRun.cleanedCsv)
      const publishedRun: NormalizationRun = {
        ...nextRun,
        checksum,
        published: true,
      }
      setRun(publishedRun)
      setDirty(false)
      setFxInput(effectiveFx.toFixed(4))
      onPublish(publishedRun)
      notify(
        'Ledger published to the Client Data Room',
        `${publishedRun.records.length} records registered under "${preset.name}" with a SHA-256 manifest.`,
        'success',
      )
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'The export could not be normalized.'
      setError(message)
      notify('Normalization stopped', message, 'warning')
    } finally {
      setIsRunning(false)
    }
  }

  const runSlug = run
    ? run.presetKey === 'dach'
      ? 'dach-subsidiary'
      : run.presetKey === 'us'
        ? 'us-hq'
        : 'custom-export'
    : 'export'

  const handleDownloadCsv = () => {
    if (!run) return
    downloadText(run.cleanedCsv, `wert-${runSlug}-normalized-ledger.csv`, 'text/csv')
    notify('CSV downloaded', `${run.records.length} clean records exported with the governed schema.`, 'success')
  }

  const handleDownloadJson = () => {
    if (!run) return
    downloadText(run.cleanedJson, `wert-${runSlug}-normalized-ledger.json`, 'application/json')
    notify('JSON downloaded', 'Normalized records and transformation metadata exported.', 'success')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] tracking-[0.24em] text-steel">01</span>
            <span className="h-px w-7 bg-slate-300" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
              Client data operations
            </span>
          </div>
          <h1 className="mt-3 font-serif text-[30px] leading-[1.1] tracking-[-0.02em] text-ink sm:text-[36px]">
            Client Export Normalizer
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-6 text-slate-600">
            Reconcile regional finance exports into one governed ledger. Every row is parsed,
            standardized, de-duplicated, and traceable before it enters the client data room.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="steel" dot>
            Data standard v3.4
          </Badge>
          <Badge tone="slate">Project Meridian</Badge>
        </div>
      </div>

      <section aria-label="Source exports" className="grid gap-3 md:grid-cols-3">
        {EXPORT_PRESETS.map((item) => {
          const Icon = PRESET_ICONS[item.key]
          const isActive = item.key === presetKey
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handlePresetSelect(item.key)}
              className={cn(
                'group relative rounded-xl border bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition',
                isActive
                  ? 'border-steel ring-1 ring-steel/20'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50',
              )}
              aria-pressed={isActive}
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-lg border',
                    isActive
                      ? 'border-sky-200 bg-sky-50 text-steel'
                      : 'border-slate-200 bg-slate-50 text-slate-500 group-hover:text-slate-600',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                {isActive ? (
                  <CheckCircle2 className="h-4 w-4 text-steel" />
                ) : (
                  <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-slate-400">
                    Select
                  </span>
                )}
              </div>
              <p className="mt-3 text-sm font-semibold text-ink">{item.name}</p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">{item.subtitle}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.badges.map((badge) => (
                  <span
                    key={badge}
                    className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.04em] text-slate-500"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </button>
          )
        })}
      </section>

      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className={PANEL} aria-label="Source payload editor">
            <CardHeading
              title="Source payload"
              description={`${preset.formatLabel} · ${preset.sourceSystem}`}
              icon={<Database className="h-3.5 w-3.5" />}
              actions={
                <Button variant="ghost" size="sm" onClick={handleRestore}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </Button>
              }
            />

            <div className="bg-[#0B1220]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                <div className="flex items-center gap-2">
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-400/80" />
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-300/80" />
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
                  </span>
                  <span className="ml-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">
                    raw_export.txt
                  </span>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-slate-600">
                  {lineCount(sourceText)} lines
                </span>
              </div>
              <textarea
                value={sourceText}
                onChange={(event) => {
                  setSourceText(event.target.value)
                  setDirty(true)
                  if (error) setError(null)
                }}
                spellCheck={false}
                aria-label="Editable source export payload"
                className="scrollbar-thin h-[286px] w-full resize-y bg-transparent px-4 py-3 font-mono text-[11px] leading-[1.7] text-slate-300 outline-none placeholder:text-slate-600 focus:ring-0"
                placeholder="Paste a CSV or TSV export here..."
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-slate-50/60 px-4 py-2.5">
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-slate-400">
                Detected source
              </span>
              <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.04em] text-slate-500">
                {preset.formatLabel}
              </span>
              <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.04em] text-slate-500">
                {preset.currencyHint === 'auto' ? 'Currency auto' : preset.currencyHint}
              </span>
              <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.04em] text-slate-500">
                {sourceDateConvention(preset.key)}
              </span>
              {run ? (
                <span className="ml-auto font-mono text-[9px] uppercase tracking-[0.08em] text-slate-400">
                  {delimiterName(run.delimiter)} delimiter
                </span>
              ) : null}
            </div>

            <div className="space-y-4 px-5 py-5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="fx-rate" className={LABEL_CLASS}>
                    EUR → USD planning rate
                  </label>
                  <div className="relative">
                    <input
                      id="fx-rate"
                      type="number"
                      min="0.5"
                      max="3"
                      step="0.0001"
                      value={fxInput}
                      onChange={(event) => {
                        setFxInput(event.target.value)
                        setDirty(true)
                      }}
                      onBlur={() => setFxInput(effectiveFx.toFixed(4))}
                      className={cn(INPUT_CLASS, 'pr-14 font-mono text-[13px] tabular-nums')}
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[9px] uppercase tracking-[0.08em] text-slate-400">
                      USD
                    </span>
                  </div>
                </div>
                <div>
                  <label htmlFor="tier-select" className={LABEL_CLASS}>
                    Data room tier
                  </label>
                  <div className="relative">
                    <select
                      id="tier-select"
                      value={confidentiality}
                      onChange={(event) => {
                        setConfidentiality(event.target.value as ConfidentialityTier)
                        setDirty(true)
                      }}
                      className={cn(INPUT_CLASS, 'appearance-none pr-8 text-[12px]')}
                    >
                      <option>Board Restricted</option>
                      <option>Workstream Shared</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
              </div>

              {error ? (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                  <div>
                    <p className="text-[11px] font-semibold text-rose-800">Parsing stopped</p>
                    <p className="mt-0.5 text-[11px] leading-4 text-rose-700">{error}</p>
                  </div>
                </div>
              ) : null}

              <Button
                onClick={handleNormalize}
                disabled={isRunning}
                className="h-11 w-full text-[13px]"
                aria-label="Normalize and reconcile exports"
              >
                {isRunning ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 text-sky-300" />
                )}
                {isRunning ? 'Reconciling exports…' : 'Normalize & Reconcile Exports'}
              </Button>

              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <p className="font-mono text-[9px] uppercase leading-4 tracking-[0.06em] text-slate-400">
                  Each run publishes a versioned artifact with a SHA-256 manifest to the Client Data
                  Room under the selected confidentiality tier.
                </p>
              </div>

              {dirty ? (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <p className="text-[11px] leading-4 text-amber-800">
                    Source or controls changed. Run normalization to refresh the ledger and publish the
                    next data room version.
                  </p>
                </div>
              ) : null}

            </div>
          </section>

          {run ? (
            <section className={PANEL} aria-label="Cleaning audit log">
              <CardHeading
                title="Cleaning audit log"
                description="Ordered transformation trace for the current run"
                icon={<Layers className="h-3.5 w-3.5" />}
                actions={<Badge tone="emerald">Trace complete</Badge>}
              />
              <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 bg-slate-50/40">
                <div className="px-4 py-3">
                  <p className="text-[9px] uppercase tracking-[0.1em] text-slate-400">Merged</p>
                  <p className="mt-1 font-mono text-sm tabular-nums text-ink">{run.stats.duplicatesMerged}</p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[9px] uppercase tracking-[0.1em] text-slate-400">Dates</p>
                  <p className="mt-1 font-mono text-sm tabular-nums text-ink">{run.stats.datesStandardized}</p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-[9px] uppercase tracking-[0.1em] text-slate-400">Anomalies</p>
                  <p className="mt-1 font-mono text-sm tabular-nums text-ink">{run.stats.anomalies}</p>
                </div>
              </div>
              <ol className="scrollbar-thin max-h-[430px] divide-y divide-slate-100 overflow-y-auto">
                {run.audit.map((event) => (
                  <li key={event.id} className="flex gap-3 px-5 py-3.5">
                    <span
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border',
                        event.severity === 'warning'
                          ? 'border-amber-200 bg-amber-50 text-amber-600'
                          : 'border-slate-200 bg-slate-50 text-slate-500',
                      )}
                    >
                      <AuditIcon category={event.category} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', SEVERITY_DOT[event.severity])} />
                          <p className="truncate text-[11px] font-semibold text-ink">{event.title}</p>
                        </div>
                        <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.04em] text-slate-400">
                          {CATEGORY_LABEL[event.category]}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-[1.55] text-slate-500">{event.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>

        <div className="min-w-0 space-y-5">
          {run ? (
            <>
              <section className={cn(PANEL, 'overflow-hidden')} aria-label="Normalized ledger summary">
                <div className="flex flex-col gap-3 border-b border-slate-200/80 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[13px] font-semibold text-ink">Normalized engagement ledger</h2>
                      {run.published ? (
                        <Badge tone="emerald" dot>
                          Published to data room
                        </Badge>
                      ) : (
                        <Badge tone="amber">Dry run</Badge>
                      )}
                      {dirty ? <Badge tone="amber">Source changed</Badge> : null}
                      {run.inputCurrency === 'EUR' ? <Badge tone="steel">FX applied</Badge> : null}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {run.presetName} · {run.sourceSystem} · generated {shortDate(run.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={handleDownloadCsv}>
                      <Download className="h-3.5 w-3.5" />
                      Clean CSV
                    </Button>
                    <Button variant="secondary" size="sm" onClick={handleDownloadJson}>
                      <Braces className="h-3.5 w-3.5" />
                      JSON
                    </Button>
                  </div>
                </div>

                <div className="border-b border-slate-100 px-5 py-3">
                  {dirty ? (
                    <div className="flex items-center gap-2 text-[11px] text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      The displayed result reflects the last run. Rerun normalization to publish the edited
                      payload.
                    </div>
                  ) : run.published ? (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>Governed artifact registered.</span>
                      <span className="font-mono text-[10px] text-emerald-700">
                        SHA-256 {trunctuateChecksum(run.checksum ?? '')}
                      </span>
                      <button
                        type="button"
                        onClick={onOpenDataRoom}
                        className="ml-auto inline-flex items-center gap-1 font-medium text-emerald-800 underline-offset-2 hover:underline"
                      >
                        Open data room
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      This is a local dry run. Run normalization to publish the ledger to the Client Data
                      Room.
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 sm:grid-cols-4 sm:divide-y-0">
                  <MetricCard
                    label="Clean records"
                    value={num(run.records.length)}
                    detail={`${num(run.stats.dataRows)} source postings scanned`}
                    icon={<Database className="h-3.5 w-3.5" />}
                    flush
                  />
                  <MetricCard
                    label="Reported revenue"
                    value={usd(totals.revenue)}
                    detail={`Direct cost ${usd(totals.cost)}`}
                    icon={<CircleDollarSign className="h-3.5 w-3.5" />}
                    tone="steel"
                    flush
                  />
                  <MetricCard
                    label="Gross margin"
                    value={usd(totals.margin)}
                    detail={`${pct(totals.marginPct)} blended margin · USD`}
                    icon={<TrendingUp className="h-3.5 w-3.5" />}
                    tone={totals.marginPct >= 30 ? 'emerald' : 'amber'}
                    flush
                  />
                  <MetricCard
                    label="Exceptions flagged"
                    value={num(run.stats.anomalies)}
                    detail={`${run.stats.duplicatesMerged} duplicates merged · ${run.stats.rowsRemoved} rows excluded`}
                    icon={<ShieldAlert className="h-3.5 w-3.5" />}
                    tone={run.stats.anomalies > 0 ? 'amber' : 'emerald'}
                    flush
                  />
                </div>
              </section>

              <section className={cn(PANEL, 'overflow-hidden')} aria-label="Normalized records">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 px-4 py-3">
                  <div className="relative min-w-[190px] flex-1 sm:max-w-[260px]">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search ledger…"
                      aria-label="Search normalized ledger"
                      className={cn(INPUT_CLASS, 'h-8 py-1.5 pl-8 text-[12px]')}
                    />
                  </div>
                  <div className="relative">
                    <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                    <select
                      value={regionFilter}
                      onChange={(event) => setRegionFilter(event.target.value)}
                      aria-label="Filter by region"
                      className={cn(INPUT_CLASS, 'h-8 w-auto min-w-[142px] appearance-none py-1.5 pl-7 pr-7 text-[11px]')}
                    >
                      <option value="all">All regions</option>
                      {regions.map((region) => (
                        <option key={region}>{region}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                  </div>
                  <div className="relative">
                    <select
                      value={unitFilter}
                      onChange={(event) => setUnitFilter(event.target.value)}
                      aria-label="Filter by business unit"
                      className={cn(INPUT_CLASS, 'h-8 w-auto min-w-[156px] appearance-none py-1.5 pr-7 text-[11px]')}
                    >
                      <option value="all">All business units</option>
                      {businessUnits.map((unit) => (
                        <option key={unit}>{unit}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                  </div>
                  {hasFilters ? (
                    <Button variant="ghost" size="sm" onClick={resetFilters}>
                      <X className="h-3.5 w-3.5" />
                      Clear
                    </Button>
                  ) : null}
                  <p className="ml-auto shrink-0 font-mono text-[9px] uppercase tracking-[0.08em] text-slate-400">
                    {filteredRecords.length} of {run.records.length}
                  </p>
                </div>

                <div className="scrollbar-thin max-h-[560px] overflow-auto">
                  <table className="w-full min-w-[960px] border-collapse text-left text-[12px]">
                    <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur">
                      <tr className="border-b border-slate-200 text-[9px] uppercase tracking-[0.12em] text-slate-500">
                        {(
                          [
                            ['id', 'Record'],
                            ['businessUnit', 'Business unit'],
                            ['region', 'Region'],
                            ['workstream', 'Workstream'],
                            ['period', 'Period'],
                            ['revenueUSD', 'Revenue'],
                            ['costUSD', 'Direct cost'],
                            ['marginUSD', 'Margin'],
                            ['status', 'Status'],
                          ] as Array<[SortKey, string]>
                        ).map(([key, label]) => (
                          <th
                            key={key}
                            scope="col"
                            className={cn(
                              'whitespace-nowrap px-2 py-2.5 font-semibold',
                              ['revenueUSD', 'costUSD', 'marginUSD'].includes(key) ? 'text-right' : '',
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => toggleSort(key)}
                              className={cn(
                                'inline-flex items-center gap-1 transition-colors hover:text-ink',
                                ['revenueUSD', 'costUSD', 'marginUSD'].includes(key)
                                  ? 'w-full justify-end'
                                  : '',
                              )}
                            >
                              {label}
                              {sortedHeader(key)}
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {filteredRecords.map((record) => (
                        <LedgerRow key={record.id} record={record} />
                      ))}
                      {filteredRecords.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="px-6 py-14 text-center">
                            <Search className="mx-auto h-5 w-5 text-slate-300" />
                            <p className="mt-2 text-sm text-slate-500">No records match the current filters.</p>
                            <button
                              type="button"
                              onClick={resetFilters}
                              className="mt-2 text-[11px] font-medium text-steel hover:underline"
                            >
                              Clear filters
                            </button>
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                    <tfoot className="sticky bottom-0 bg-white/95 backdrop-blur">
                      <tr className="border-t border-slate-200 text-[11px] font-semibold text-ink">
                        <td colSpan={5} className="px-2 py-2.5 text-[9px] uppercase tracking-[0.12em] text-slate-500">
                          Filtered total
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums">{usd(filteredTotals.revenue)}</td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums">{usd(filteredTotals.cost)}</td>
                        <td
                          className={cn(
                            'px-2 py-2.5 text-right font-mono tabular-nums',
                            filteredTotals.margin < 0 ? 'text-rose-600' : 'text-emerald-700',
                          )}
                        >
                          <div className="leading-4">{usd(filteredTotals.margin)}</div>
                          <div className="text-[9px] font-normal leading-3 text-slate-400">
                            {filteredTotals.revenue !== 0
                              ? pct((filteredTotals.margin / filteredTotals.revenue) * 100)
                              : '—'}
                          </div>
                        </td>
                        <td className="px-2 py-2.5" />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <section className={cn(PANEL, 'flex min-h-[480px] flex-col items-center justify-center px-8 text-center')}>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                <Database className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-serif text-xl text-ink">No ledger loaded</h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Select a client export or paste a delimited file, then run normalization to construct the
                governed ledger.
              </p>
              <Button className="mt-5" onClick={handleNormalize}>
                <Sparkles className="h-4 w-4 text-sky-300" />
                Normalize & Reconcile Exports
              </Button>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

function LedgerRow({ record }: { record: NormalizedRecord }) {
  return (
    <tr className="transition-colors hover:bg-slate-50/80">
      <td className="whitespace-nowrap px-2 py-2.5">
        <div className="flex items-center gap-1.5">
          {record.flags.length > 0 ? (
            <span title={record.flags.join(' · ')}>
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            </span>
          ) : (
            <span className="h-3.5 w-3.5" />
          )}
          <span className="font-mono text-[10px] font-medium text-steel">{record.id}</span>
        </div>
      </td>
      <td className="max-w-[160px] truncate whitespace-nowrap px-2 py-2.5 text-[12px] text-slate-700" title={record.businessUnit}>{record.businessUnit}</td>
      <td className="max-w-[155px] truncate whitespace-nowrap px-2 py-2.5 text-[12px] text-slate-600" title={record.region}>{record.region}</td>
      <td className="max-w-[180px] truncate px-2 py-2.5 text-[12px] text-slate-600" title={record.workstream}>{record.workstream}</td>
      <td className="whitespace-nowrap px-2 py-2.5 font-mono text-[10px] text-slate-500">{record.period}</td>
      <td className="whitespace-nowrap px-2 py-2.5 text-right font-mono text-[11px] tabular-nums text-slate-700">
        {usd(record.revenueUSD)}
      </td>
      <td className="whitespace-nowrap px-2 py-2.5 text-right font-mono text-[11px] tabular-nums text-slate-500">
        {usd(record.costUSD)}
      </td>
      <td
        className={cn(
          'whitespace-nowrap px-2 py-2.5 text-right font-mono text-[11px] font-medium tabular-nums',
          record.marginUSD < 0 ? 'text-rose-600' : 'text-emerald-700',
        )}
      >
        <div className="leading-4">{usd(record.marginUSD)}</div>
        <div className="text-[9px] font-normal leading-3 tabular-nums text-slate-400">
          {pct(record.marginPct)}
        </div>
      </td>
      <td className="whitespace-nowrap px-2 py-2.5">
        <Badge tone={statusTone(record.status)}>{record.status}</Badge>
      </td>
    </tr>
  )
}
