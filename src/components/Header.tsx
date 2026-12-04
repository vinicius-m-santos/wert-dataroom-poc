import { CalendarDays, Database, FolderLock, Lock, Users } from 'lucide-react'
import { cn } from '../lib/cn'
import { ENGAGEMENT } from '../lib/data'
import { initials } from '../lib/format'
import type { TabKey } from '../lib/types'

const TABS: Array<{
  key: TabKey
  number: string
  label: string
  shortLabel: string
  icon: typeof Database
}> = [
  {
    key: 'normalizer',
    number: '01',
    label: 'Client Export Normalizer (ETL)',
    shortLabel: 'Export Normalizer',
    icon: Database,
  },
  {
    key: 'staffing',
    number: '02',
    label: 'Engagement Staffing Planner',
    shortLabel: 'Staffing Planner',
    icon: Users,
  },
  {
    key: 'dataroom',
    number: '03',
    label: 'Client Data Room',
    shortLabel: 'Client Data Room',
    icon: FolderLock,
  },
]

export function Header({
  activeTab,
  onTabChange,
  artifactCount,
}: {
  activeTab: TabKey
  onTabChange: (tab: TabKey) => void
  artifactCount: number
}) {
  const today = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date())

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink text-white">
      <div className="paper-grid">
        <div className="mx-auto flex h-[74px] max-w-[1480px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center border border-white/20 bg-white/[0.045]">
              <span className="font-serif text-[21px] leading-none text-white">W</span>
              <span className="absolute -bottom-px -right-px h-2 w-2 bg-steel" />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <p className="font-serif text-[17px] leading-none tracking-[0.12em] text-white sm:text-[18px]">
                  WERT GROUP
                </p>
                <span className="font-mono text-[10px] tracking-[0.12em] text-slate-500">//</span>
              </div>
              <p className="mt-1.5 truncate font-mono text-[9px] tracking-[0.12em] text-slate-400 sm:text-[10px]">
                Internal Analytics &amp; Engagement Platform
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-5 lg:flex">
            <div className="flex items-center gap-2 border-r border-white/10 pr-5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-slate-300">
                  Engagement live
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">{ENGAGEMENT.name} · {ENGAGEMENT.code}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <CalendarDays className="h-3.5 w-3.5" />
              <span className="font-mono text-[10px] uppercase tracking-[0.08em]">{today}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-[10px] font-semibold text-slate-200">
                {initials(ENGAGEMENT.principal)}
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-200">{ENGAGEMENT.principal}</p>
                <p className="text-[9px] uppercase tracking-[0.08em] text-slate-500">{ENGAGEMENT.principalRole}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <Lock className="h-3.5 w-3.5 text-slate-500" />
            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">
              Confidential
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-white/[0.07] bg-[#0b1324]">
        <div className="mx-auto flex max-w-[1480px] gap-0 overflow-x-auto px-2 sm:px-4 lg:px-7">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.key)}
                className={cn(
                  'group relative flex shrink-0 items-center gap-2.5 whitespace-nowrap border-b-2 px-3 py-3.5 text-left transition-colors sm:px-4',
                  isActive
                    ? 'border-sky-400 text-white'
                    : 'border-transparent text-slate-400 hover:border-white/10 hover:text-slate-200',
                )}
              >
                <span
                  className={cn(
                    'hidden font-mono text-[9px] tracking-[0.12em] sm:inline',
                    isActive ? 'text-sky-400' : 'text-slate-600 group-hover:text-slate-500',
                  )}
                >
                  {tab.number}
                </span>
                <Icon className={cn('h-4 w-4', isActive ? 'text-sky-300' : 'text-slate-500')} />
                <span className="text-[12px] font-medium tracking-[0.01em]">
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="md:hidden">{tab.shortLabel}</span>
                </span>
                {tab.key === 'dataroom' ? (
                  <span
                    className={cn(
                      'ml-0.5 rounded border px-1.5 py-px font-mono text-[9px] leading-4',
                      isActive
                        ? 'border-white/15 bg-white/10 text-slate-200'
                        : 'border-white/10 bg-white/[0.03] text-slate-500',
                    )}
                  >
                    {artifactCount}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      </div>
    </header>
  )
}
