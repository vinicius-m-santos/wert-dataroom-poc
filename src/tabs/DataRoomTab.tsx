import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  FolderLock,
  Info,
  Layers,
  Loader2,
  Lock,
  Presentation,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react'
import { cn } from '../lib/cn'
import { randomId, sha256Hex } from '../lib/checksum'
import { ENGAGEMENT } from '../lib/data'
import { copyText, dateTime, downloadText, num, shortDate, trunctuateChecksum, usd } from '../lib/format'
import type { ArtifactType, DataRoomArtifact, Notify } from '../lib/types'
import {
  Badge,
  Button,
  CardHeading,
  INPUT_CLASS,
  MetricCard,
  PANEL,
} from '../components/ui'

interface DataRoomTabProps {
  artifacts: DataRoomArtifact[]
  notify: Notify
  onOpenNormalizer: () => void
}

type VerificationState = 'checking' | 'verified' | 'mismatch' | 'unregistered'

const TYPE_ICONS: Record<ArtifactType, typeof Database> = {
  'Normalized dataset': Database,
  'Executive deck': Presentation,
  Workbook: FileSpreadsheet,
  'Board memo': FileText,
}

const TYPE_OPTIONS: Array<ArtifactType | 'All types'> = [
  'All types',
  'Normalized dataset',
  'Executive deck',
  'Workbook',
  'Board memo',
]

function mimeForFile(fileName: string): string {
  if (fileName.endsWith('.csv')) return 'text/csv'
  if (fileName.endsWith('.json')) return 'application/json'
  return 'text/markdown'
}

export function DataRoomTab({ artifacts, notify, onOpenNormalizer }: DataRoomTabProps) {
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<ArtifactType | 'All types'>('All types')
  const [tierFilter, setTierFilter] = useState<'All tiers' | 'Board Restricted' | 'Workstream Shared'>(
    'All tiers',
  )
  const [sortOrder, setSortOrder] = useState<'updated' | 'name' | 'version'>('updated')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [verification, setVerification] = useState<Record<string, VerificationState>>({})

  const selectedArtifact = artifacts.find((artifact) => artifact.id === selectedId) ?? null

  const filteredArtifacts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    const rows = artifacts.filter((artifact) => {
      const matchesQuery =
        !normalizedQuery ||
        [
          artifact.name,
          artifact.description,
          artifact.workstream,
          artifact.owner,
          artifact.sourceSystem,
          artifact.type,
        ]
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery)
      const matchesType = typeFilter === 'All types' || artifact.type === typeFilter
      const matchesTier = tierFilter === 'All tiers' || artifact.confidentiality === tierFilter
      return matchesQuery && matchesType && matchesTier
    })

    return [...rows].sort((left, right) => {
      if (sortOrder === 'name') return left.name.localeCompare(right.name)
      if (sortOrder === 'version') {
        return right.version.localeCompare(left.version, undefined, { numeric: true })
      }
      return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()
    })
  }, [artifacts, query, typeFilter, tierFilter, sortOrder])

  const boardRestricted = artifacts.filter((artifact) => artifact.confidentiality === 'Board Restricted')
  const normalizedDatasets = artifacts.filter((artifact) => artifact.type === 'Normalized dataset')
  const latestUpdated = artifacts.reduce(
    (latest, artifact) => (artifact.updatedAt > latest ? artifact.updatedAt : latest),
    artifacts[0]?.updatedAt ?? new Date().toISOString(),
  )

  useEffect(() => {
    if (!selectedArtifact) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedId(null)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKey)
    }
  }, [selectedArtifact])

  const handleVerify = async (artifact: DataRoomArtifact) => {
    setVerification((current) => ({ ...current, [artifact.id]: 'checking' }))
    try {
      const actual = await sha256Hex(artifact.content)
      const state: VerificationState = artifact.checksum
        ? actual === artifact.checksum
          ? 'verified'
          : 'mismatch'
        : 'unregistered'
      setVerification((current) => ({ ...current, [artifact.id]: state }))
      if (state === 'verified') {
        notify('Integrity verified', `${artifact.name} matches the registered SHA-256 digest.`, 'success')
      } else if (state === 'mismatch') {
        notify('Integrity mismatch', `${artifact.name} does not match the registered digest.`, 'warning')
      } else {
        notify('Checksum unavailable', 'The artifact has not yet been sealed with a content digest.', 'warning')
      }
    } catch {
      setVerification((current) => ({ ...current, [artifact.id]: 'mismatch' }))
      notify('Verification failed', 'The content digest could not be computed.', 'warning')
    }
  }

  const handleCopyChecksum = async (checksum: string) => {
    if (!checksum) {
      notify('Checksum unavailable', 'The content digest is still being calculated.', 'warning')
      return
    }
    const copied = await copyText(checksum)
    notify(
      copied ? 'Checksum copied' : 'Copy unavailable',
      copied ? 'SHA-256 digest copied to the clipboard.' : 'Select the checksum text to copy it manually.',
      copied ? 'success' : 'warning',
    )
  }

  const handleDownload = (artifact: DataRoomArtifact) => {
    downloadText(artifact.content, artifact.fileName, mimeForFile(artifact.fileName))
    notify('Artifact downloaded', `${artifact.name} · v${artifact.version}`, 'success')
  }

  const handleRoomManifest = () => {
    const payload = {
      manifest_id: randomId('room-manifest'),
      engagement: ENGAGEMENT,
      generated_at: new Date().toISOString(),
      artifact_count: filteredArtifacts.length,
      confidentiality_summary: {
        board_restricted: filteredArtifacts.filter((artifact) => artifact.confidentiality === 'Board Restricted')
          .length,
        workstream_shared: filteredArtifacts.filter(
          (artifact) => artifact.confidentiality === 'Workstream Shared',
        ).length,
      },
      artifacts: filteredArtifacts.map((artifact) => ({
        id: artifact.id,
        name: artifact.name,
        type: artifact.type,
        confidentiality: artifact.confidentiality,
        workstream: artifact.workstream,
        version: artifact.version,
        source_system: artifact.sourceSystem,
        updated_at: artifact.updatedAt,
        checksum_sha256: artifact.checksum,
        file: artifact.fileName,
        generated_by_normalizer: artifact.generated ?? false,
      })),
    }
    downloadText(
      JSON.stringify(payload, null, 2),
      'wert-client-data-room-manifest.json',
      'application/json',
    )
    notify('Room manifest downloaded', `${filteredArtifacts.length} artifacts indexed with current digests.`, 'success')
  }

  const totalRows = artifacts.reduce(
    (sum, artifact) => sum + (artifact.metrics?.records ?? artifact.rowCount ?? 0),
    0,
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] tracking-[0.24em] text-steel">03</span>
            <span className="h-px w-7 bg-slate-300" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
              Controlled engagement workspace
            </span>
          </div>
          <h1 className="mt-3 font-serif text-[30px] leading-[1.1] tracking-[-0.02em] text-ink sm:text-[36px]">
            Client Data Room
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-6 text-slate-600">
            A governed repository for engagement artifacts, normalized datasets, version lineage, and
            access-tier controls. Every publication carries a content digest.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="emerald" dot>
            Integrity register live
          </Badge>
          <Button variant="secondary" size="sm" onClick={handleRoomManifest}>
            <Download className="h-3.5 w-3.5" />
            Room manifest
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Governed artifacts"
          value={num(artifacts.length)}
          detail="Across 3 active workstreams"
          icon={<FolderLock className="h-3.5 w-3.5" />}
          tone="steel"
        />
        <MetricCard
          label="Board restricted"
          value={num(boardRestricted.length)}
          detail="Board committee & named principals"
          icon={<Lock className="h-3.5 w-3.5" />}
          tone={boardRestricted.length > 0 ? 'steel' : 'default'}
        />
        <MetricCard
          label="Normalized datasets"
          value={num(normalizedDatasets.length)}
          detail={`${num(totalRows)} governed records indexed`}
          icon={<Database className="h-3.5 w-3.5" />}
          tone="emerald"
        />
        <MetricCard
          label="Latest publication"
          value={shortDate(latestUpdated)}
          detail={`${ENGAGEMENT.name} · ${ENGAGEMENT.phase}`}
          icon={<Clock className="h-3.5 w-3.5" />}
        />
      </div>

      <section className={cn(PANEL, 'overflow-hidden')} aria-label="Artifact repository">
        <CardHeading
          title="Artifact repository"
          description="Versioned engagement deliverables with source lineage and confidentiality controls."
          icon={<Layers className="h-3.5 w-3.5" />}
          actions={<Badge tone="slate">{filteredArtifacts.length} visible</Badge>}
        />

        <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50/50 px-4 py-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by artifact, owner, workstream, or source system…"
              aria-label="Search governed artifacts"
              className={cn(INPUT_CLASS, 'h-8 py-1.5 pl-8 text-[12px]')}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 lg:flex lg:w-auto">
            <div className="relative">
              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value as ArtifactType | 'All types')}
                aria-label="Filter by artifact type"
                className={cn(INPUT_CLASS, 'h-8 appearance-none py-1.5 pr-7 text-[11px]')}
              >
                {TYPE_OPTIONS.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
            <div className="relative">
              <select
                value={tierFilter}
                onChange={(event) =>
                  setTierFilter(
                    event.target.value as 'All tiers' | 'Board Restricted' | 'Workstream Shared',
                  )
                }
                aria-label="Filter by confidentiality tier"
                className={cn(INPUT_CLASS, 'h-8 appearance-none py-1.5 pr-7 text-[11px]')}
              >
                <option>All tiers</option>
                <option>Board Restricted</option>
                <option>Workstream Shared</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
            <div className="relative">
              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value as 'updated' | 'name' | 'version')}
                aria-label="Sort artifacts"
                className={cn(INPUT_CLASS, 'h-8 appearance-none py-1.5 pr-7 text-[11px]')}
              >
                <option value="updated">Recently updated</option>
                <option value="name">Name A–Z</option>
                <option value="version">Latest version</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[1160px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-[9px] uppercase tracking-[0.12em] text-slate-500">
                <th scope="col" className="px-5 py-3 font-semibold">
                  Artifact
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Type
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Confidentiality
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Workstream
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Version
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Lineage
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Updated
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Integrity
                </th>
                <th scope="col" className="w-10 px-3 py-3">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredArtifacts.map((artifact) => {
                const Icon = TYPE_ICONS[artifact.type]
                return (
                  <tr
                    key={artifact.id}
                    onClick={() => setSelectedId(artifact.id)}
                    className="group cursor-pointer transition-colors hover:bg-slate-50/80"
                  >
                    <td className="max-w-[280px] px-5 py-3">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          setSelectedId(artifact.id)
                        }}
                        className="block max-w-full text-left"
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-[12px] font-semibold leading-4 text-ink group-hover:text-steel">
                            {artifact.name}
                          </span>
                          {artifact.generated ? <Badge tone="steel">Normalizer</Badge> : null}
                        </span>
                        <span className="mt-0.5 block truncate font-mono text-[9px] uppercase tracking-[0.03em] text-slate-400">
                          Owner {artifact.owner} · {artifact.fileName}
                        </span>
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                        <Icon className="h-3.5 w-3.5 text-slate-400" />
                        {artifact.type}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <Badge
                        tone={artifact.confidentiality === 'Board Restricted' ? 'navy' : 'steel'}
                        className="normal-case tracking-normal"
                      >
                        {artifact.confidentiality === 'Board Restricted' ? (
                          <Lock className="h-2.5 w-2.5" />
                        ) : (
                          <Users className="h-2.5 w-2.5" />
                        )}
                        {artifact.confidentiality}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <p className="text-[11px] text-slate-600">{artifact.workstream}</p>
                      <p className="font-mono text-[9px] uppercase tracking-[0.04em] text-slate-400">
                        {artifact.workstreamCode}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="font-mono text-[11px] tabular-nums text-slate-700">v{artifact.version}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        {artifact.sourceSystem}
                      </span>
                      <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.03em] text-slate-400">
                        {artifact.generated ? 'Normalizer publish' : 'Workstream authored'}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[11px] text-slate-500">
                      {shortDate(artifact.updatedAt)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[9px] text-slate-500">
                        <ShieldCheck className="h-3 w-3 text-emerald-500" />
                        {artifact.checksum ? trunctuateChecksum(artifact.checksum, 8, 4) : 'Calculating'}
                      </span>
                      <p className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.08em] text-slate-400">
                        SHA-256
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
                    </td>
                  </tr>
                )
              })}
              {filteredArtifacts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center">
                    <Search className="mx-auto h-5 w-5 text-slate-300" />
                    <p className="mt-2 text-sm text-slate-500">No artifacts match the current filters.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('')
                        setTypeFilter('All types')
                        setTierFilter('All tiers')
                      }}
                      className="mt-2 text-[11px] font-medium text-steel hover:underline"
                    >
                      Clear filters
                    </button>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50/60 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] leading-4 text-slate-400">
            Artifacts are immutable by version. Every publication is sealed with a SHA-256 content digest.
          </p>
          <div className="flex items-center gap-3 font-mono text-[9px] uppercase tracking-[0.06em] text-slate-400">
            <span className="flex items-center gap-1">
              <Lock className="h-3 w-3" /> Board restricted
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" /> Workstream shared
            </span>
          </div>
        </div>
      </section>

      {selectedArtifact ? (
        <ArtifactDrawer
          artifact={selectedArtifact}
          verification={verification[selectedArtifact.id]}
          onClose={() => setSelectedId(null)}
          onVerify={() => void handleVerify(selectedArtifact)}
          onCopyChecksum={() => void handleCopyChecksum(selectedArtifact.checksum)}
          onDownload={() => handleDownload(selectedArtifact)}
          onOpenNormalizer={() => {
            setSelectedId(null)
            onOpenNormalizer()
          }}
        />
      ) : null}
    </div>
  )
}

function ArtifactDrawer({
  artifact,
  verification,
  onClose,
  onVerify,
  onCopyChecksum,
  onDownload,
  onOpenNormalizer,
}: {
  artifact: DataRoomArtifact
  verification?: VerificationState
  onClose: () => void
  onVerify: () => void
  onCopyChecksum: () => void
  onDownload: () => void
  onOpenNormalizer: () => void
}) {
  const Icon = TYPE_ICONS[artifact.type]
  const versions =
    artifact.versions.length > 0
      ? artifact.versions
      : [
          {
            version: artifact.version,
            date: artifact.updatedAt,
            checksum: artifact.checksum,
            note: 'Current governed version.',
          },
        ]

  const fileSize = `${Math.max(1, Math.round(new Blob([artifact.content]).size / 1024))} KB`
  const recordCount = artifact.metrics?.records ?? artifact.rowCount

  return (
    <>
      <div
        className="animate-fade-in fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${artifact.name} details`}
        className="animate-drawer-in fixed inset-y-0 right-0 z-50 flex w-full max-w-[590px] flex-col border-l border-slate-200 bg-paper shadow-[-24px_0_60px_rgba(15,23,42,0.18)]"
      >
        <div className="flex-none border-b border-slate-200 bg-white px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
                  <Icon className="h-4 w-4" />
                </span>
                <Badge
                  tone={artifact.confidentiality === 'Board Restricted' ? 'navy' : 'steel'}
                  className="normal-case tracking-normal"
                >
                  {artifact.confidentiality === 'Board Restricted' ? (
                    <Lock className="h-2.5 w-2.5" />
                  ) : (
                    <Users className="h-2.5 w-2.5" />
                  )}
                  {artifact.confidentiality}
                </Badge>
                {artifact.generated ? <Badge tone="emerald">Normalizer output</Badge> : null}
              </div>
              <h2 className="mt-3 font-serif text-[23px] leading-[1.2] tracking-[-0.01em] text-ink">
                {artifact.name}
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                {artifact.type} · v{artifact.version} · {artifact.workstream}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close artifact details"
              autoFocus
              className="shrink-0 rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-slate-300 hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto">
          <div className="space-y-5 px-6 py-5">
            <p className="text-[13px] leading-6 text-slate-600">{artifact.description}</p>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Owner</p>
                <p className="mt-1 text-[12px] font-medium text-ink">{artifact.owner}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Updated</p>
                <p className="mt-1 text-[12px] font-medium text-ink">{shortDate(artifact.updatedAt)}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Source</p>
                <p className="mt-1 text-[12px] font-medium text-ink">{artifact.sourceSystem}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">Artifact</p>
                <p className="mt-1 truncate font-mono text-[10px] text-ink">{artifact.fileName}</p>
                <p className="mt-0.5 font-mono text-[9px] uppercase text-slate-400">
                  {fileSize}
                  {recordCount ? ` · ${num(recordCount)} records` : ''}
                </p>
              </div>
            </div>

            {artifact.metrics ? (
              <div className="rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                    Dataset summary
                  </p>
                  <Badge tone="slate">USD</Badge>
                </div>
                <div className="grid grid-cols-3 divide-x divide-slate-100">
                  <div className="px-4 py-3.5">
                    <p className="text-[9px] uppercase tracking-[0.08em] text-slate-400">Records</p>
                    <p className="mt-1 font-mono text-[13px] tabular-nums text-ink">
                      {num(artifact.metrics.records ?? recordCount ?? 0)}
                    </p>
                  </div>
                  <div className="px-4 py-3.5">
                    <p className="text-[9px] uppercase tracking-[0.08em] text-slate-400">Revenue</p>
                    <p className="mt-1 font-mono text-[13px] tabular-nums text-ink">
                      {artifact.metrics.revenueUSD ? usd(artifact.metrics.revenueUSD) : '—'}
                    </p>
                  </div>
                  <div className="px-4 py-3.5">
                    <p className="text-[9px] uppercase tracking-[0.08em] text-slate-400">FX rate</p>
                    <p className="mt-1 font-mono text-[13px] tabular-nums text-ink">
                      {artifact.metrics.fxRate ? artifact.metrics.fxRate.toFixed(4) : '—'}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                  <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                    Content integrity
                  </p>
                </div>
                {verification === 'verified' ? (
                  <Badge tone="emerald">
                    <CheckCircle2 className="h-2.5 w-2.5" /> Verified
                  </Badge>
                ) : null}
                {verification === 'checking' ? (
                  <Badge tone="slate">
                    <Loader2 className="h-2.5 w-2.5 animate-spin" /> Checking
                  </Badge>
                ) : null}
                {verification === 'mismatch' ? (
                  <Badge tone="rose">
                    <ShieldAlert className="h-2.5 w-2.5" /> Mismatch
                  </Badge>
                ) : null}
                {verification === 'unregistered' ? <Badge tone="amber">Unregistered</Badge> : null}
              </div>
              <div className="px-4 py-3.5">
                <p className="font-mono text-[9px] uppercase tracking-[0.08em] text-slate-400">
                  SHA-256 content digest
                </p>
                <p className="mt-1 break-all font-mono text-[10px] leading-5 text-slate-600">
                  {artifact.checksum || 'Calculating content digest…'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={onCopyChecksum}>
                    <Copy className="h-3.5 w-3.5" />
                    Copy checksum
                  </Button>
                  <Button variant="secondary" size="sm" onClick={onVerify}>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verify integrity
                  </Button>
                </div>
                {verification === 'verified' ? (
                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Content matches the registered digest.
                  </p>
                ) : null}
                {verification === 'mismatch' ? (
                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-rose-700">
                    <ShieldAlert className="h-3 w-3" />
                    Content digest does not match the registry. Notify the engagement data steward.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Ingestion lineage
                </p>
              </div>
              <div className="mt-4">
                <LineageStep
                  icon={<Database className="h-3.5 w-3.5" />}
                  label="Source system"
                  value={artifact.sourceSystem}
                  badge={artifact.generated ? 'Raw export' : 'Authoring system'}
                />
                <div className="ml-[15px] h-4 border-l border-dashed border-slate-300" />
                <LineageStep
                  icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                  label="Control layer"
                  value={artifact.generated ? 'Client Export Normalizer · data standard v3.4' : 'Engagement quality review'}
                  badge={artifact.generated ? 'Validated' : 'Reviewed'}
                />
                <div className="ml-[15px] h-4 border-l border-dashed border-slate-300" />
                <LineageStep
                  icon={<ShieldCheck className="h-3.5 w-3.5" />}
                  label="Governed artifact"
                  value={`${artifact.workstreamCode} · v${artifact.version} · ${artifact.confidentiality}`}
                  badge="Sealed"
                />
              </div>
              {artifact.generated ? (
                <button
                  type="button"
                  onClick={onOpenNormalizer}
                  className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-steel hover:underline"
                >
                  Open source in the export normalizer
                  <ChevronRight className="h-3 w-3" />
                </button>
              ) : null}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-slate-400" />
                  <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                    Version history
                  </p>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-slate-400">
                  {versions.length} versions
                </span>
              </div>
              <ol className="divide-y divide-slate-100">
                {versions.map((version) => (
                  <li key={`${version.version}-${version.date}`} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-ink">
                          v{version.version}
                        </span>
                        {version.version === artifact.version ? <Badge tone="emerald">Current</Badge> : null}
                      </div>
                      <span className="font-mono text-[9px] text-slate-400">{shortDate(version.date)}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-4 text-slate-500">{version.note}</p>
                    <p className="mt-1 font-mono text-[9px] text-slate-400">
                      {version.checksum ? trunctuateChecksum(version.checksum, 10, 6) : 'Digest pending'}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {artifact.confidentiality === 'Board Restricted' ? (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <p className="text-[10px] leading-4 text-amber-800">
                  Board Restricted. Distribution is limited to the Board Transaction Committee, the Chief
                  Executive Officer, and named engagement principals. Do not forward outside the control
                  group.
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-3">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-steel" />
                <p className="text-[10px] leading-4 text-sky-900">
                  Workstream Shared. Available to active members of {artifact.workstream}. External
                  distribution requires engagement manager approval.
                </p>
              </div>
            )}

            <div className="flex items-center gap-2 text-[10px] text-slate-400">
              <CalendarDays className="h-3 w-3" />
              Published {dateTime(artifact.updatedAt)} · {ENGAGEMENT.code}
            </div>
          </div>
        </div>

        <div className="flex-none border-t border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[9px] uppercase tracking-[0.08em] text-slate-400">
                Download current version
              </p>
              <p className="truncate font-mono text-[10px] text-slate-600">{artifact.fileName}</p>
            </div>
            <Button onClick={onDownload} className="shrink-0">
              <Download className="h-4 w-4" />
              Download artifact
            </Button>
          </div>
        </div>
      </aside>
    </>
  )
}

function LineageStep({
  icon,
  label,
  value,
  badge,
}: {
  icon: ReactNode
  label: string
  value: string
  badge: string
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">{label}</p>
          <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-px font-mono text-[8px] uppercase tracking-[0.04em] text-slate-500">
            {badge}
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-slate-600">{value}</p>
      </div>
    </div>
  )
}
