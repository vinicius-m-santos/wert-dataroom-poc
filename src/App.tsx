import { useCallback, useEffect, useState } from 'react'
import { Header } from './components/Header'
import { ToastViewport } from './components/ui'
import { randomId, sha256Hex } from './lib/checksum'
import { ENGAGEMENT, SEED_ARTIFACTS } from './lib/data'
import type {
  DataRoomArtifact,
  NormalizationRun,
  Notify,
  TabKey,
  ToastMessage,
} from './lib/types'
import { DataRoomTab } from './tabs/DataRoomTab'
import { NormalizerTab } from './tabs/NormalizerTab'
import { StaffingTab } from './tabs/StaffingTab'

function bumpVersion(version: string): string {
  const [majorRaw, minorRaw] = version.split('.')
  const major = Number.isFinite(Number(majorRaw)) ? Number(majorRaw) : 1
  const minor = Number.isFinite(Number(minorRaw)) ? Number(minorRaw) : 0
  return `${major}.${minor + 1}`
}

function workstreamForPreset(presetKey: string): { name: string; code: string } {
  if (presetKey === 'dach') return { name: 'DACH Post-Merger Integration', code: 'DACH-PMI' }
  if (presetKey === 'us') return { name: 'US HQ Operating Model', code: 'US-HQ' }
  return { name: 'Cross-Workstream', code: 'X-WS' }
}

function fileSlug(presetKey: string): string {
  if (presetKey === 'dach') return 'dach-subsidiary'
  if (presetKey === 'us') return 'us-hq'
  return 'custom-export'
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('normalizer')
  const [artifacts, setArtifacts] = useState<DataRoomArtifact[]>(SEED_ARTIFACTS)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify: Notify = useCallback((title, detail, tone = 'info') => {
    const id = Date.now() + Math.round(Math.random() * 1000)
    setToasts((current) => [...current.slice(-2), { id, title, detail, tone }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 5200)
  }, [])

  useEffect(() => {
    let cancelled = false

    const hydrateArtifacts = async () => {
      const resolved = await Promise.all(
        SEED_ARTIFACTS.map(async (artifact) => ({
          id: artifact.id,
          checksum: await sha256Hex(artifact.content),
          versions: await Promise.all(
            artifact.versions.map(async (version) => ({
              ...version,
              checksum: await sha256Hex(
                `${artifact.id}:${version.version}:${version.date}:${artifact.content}`,
              ),
            })),
          ),
        })),
      )

      if (cancelled) return
      const registry = new Map(resolved.map((entry) => [entry.id, entry]))
      setArtifacts((current) =>
        current.map((artifact) => {
          const sealed = registry.get(artifact.id)
          if (!sealed || artifact.checksum) return artifact
          return { ...artifact, checksum: sealed.checksum, versions: sealed.versions }
        }),
      )
    }

    void hydrateArtifacts()
    return () => {
      cancelled = true
    }
  }, [])

  const handlePublish = useCallback((run: NormalizationRun) => {
    const now = new Date().toISOString()
    const seriesKey = `normalizer:${run.presetKey}`
    const workstream = workstreamForPreset(run.presetKey)
    const totalRevenue = run.records.reduce((sum, record) => sum + record.revenueUSD, 0)
    const totalCost = run.records.reduce((sum, record) => sum + record.costUSD, 0)

    setArtifacts((current) => {
      const existing = current.find((artifact) => artifact.seriesKey === seriesKey)
      const nextVersion = existing ? bumpVersion(existing.version) : '1.0'
      const historyEntry = {
        version: nextVersion,
        date: run.createdAt,
        checksum: run.checksum ?? '',
        note: `Published from ${run.presetName}. ${run.records.length} records reconciled and sealed.`,
      }

      const nextArtifact: DataRoomArtifact = {
        id: existing?.id ?? randomId('artifact'),
        name: `${run.presetName} — Normalized Ledger`,
        type: 'Normalized dataset',
        confidentiality: run.confidentiality,
        workstream: workstream.name,
        workstreamCode: workstream.code,
        owner: 'Data Operations',
        version: nextVersion,
        updatedAt: run.createdAt || now,
        sourceSystem: run.sourceSystem,
        description: `${run.records.length} reconciled postings from the ${run.presetName} export. ${run.stats.rowsRemoved} non-tabular rows excluded, ${run.stats.duplicatesMerged} duplicate postings merged, and ${run.stats.anomalies} exception conditions flagged before publication.`,
        content: run.cleanedCsv,
        fileName: `wert-${fileSlug(run.presetKey)}-normalized-v${nextVersion.replace('.', '-')}.csv`,
        checksum: run.checksum ?? '',
        versions: [historyEntry, ...(existing?.versions ?? [])],
        rowCount: run.records.length,
        metrics: {
          records: run.records.length,
          revenueUSD: totalRevenue,
          costUSD: totalCost,
          fxRate: run.inputCurrency === 'EUR' ? run.fxRate : 1,
        },
        seriesKey,
        generated: true,
      }

      if (existing) {
        return current.map((artifact) => (artifact.id === existing.id ? nextArtifact : artifact))
      }
      return [nextArtifact, ...current]
    })
  }, [])

  const changeTab = useCallback((tab: TabKey) => {
    setActiveTab(tab)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  return (
    <div className="flex min-h-screen flex-col">
      <Header activeTab={activeTab} onTabChange={changeTab} artifactCount={artifacts.length} />

      <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <div className={activeTab === 'normalizer' ? 'block' : 'hidden'}>
          <NormalizerTab
            onPublish={handlePublish}
            onOpenDataRoom={() => changeTab('dataroom')}
            notify={notify}
          />
        </div>
        <div className={activeTab === 'staffing' ? 'block' : 'hidden'}>
          <StaffingTab notify={notify} />
        </div>
        <div className={activeTab === 'dataroom' ? 'block' : 'hidden'}>
          <DataRoomTab artifacts={artifacts} notify={notify} onOpenNormalizer={() => changeTab('normalizer')} />
        </div>
      </main>

      <footer className="mt-8 border-t border-slate-200/80 bg-white/70">
        <div className="mx-auto flex max-w-[1480px] flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center border border-slate-300 bg-white">
              <span className="font-serif text-sm text-ink">W</span>
            </div>
            <div>
              <p className="font-serif text-[12px] tracking-[0.12em] text-ink">WERT GROUP</p>
              <p className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-slate-400">
                Internal Analytics &amp; Engagement Platform
              </p>
            </div>
          </div>
          <p className="max-w-2xl text-[10px] leading-4 text-slate-500">
            Confidential — internal use only. Client information in this workspace is governed by the{' '}
            {ENGAGEMENT.name} data handling protocol. Distribution outside the designated control group
            requires engagement partner approval.
          </p>
          <div className="flex items-center gap-4 font-mono text-[8px] uppercase tracking-[0.1em] text-slate-400">
            <span>Boston · London · Zürich</span>
            <span className="hidden h-3 w-px bg-slate-200 sm:block" />
            <span>Platform 4.12.0</span>
          </div>
        </div>
      </footer>

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
