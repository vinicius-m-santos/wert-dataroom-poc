import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  Info,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  Users,
} from 'lucide-react'
import { cn } from '../lib/cn'
import { decimal, initials, num, pct, usd } from '../lib/format'
import type { Notify } from '../lib/types'
import { Badge, Button, CardHeading, MetricCard, PANEL } from '../components/ui'

interface Consultant {
  id: string
  name: string
  role: string
  focus: string
  capacity: number
}

interface Workstream {
  id: string
  name: string
  client: string
  code: string
  color: string
  billRate: number
  costRate: number
}

type AllocationMap = Record<string, Record<string, number>>

const CONSULTANTS: Consultant[] = [
  { id: 'ew', name: 'Eleanor Whitfield', role: 'Principal', focus: 'Board & value office', capacity: 40 },
  { id: 'mf', name: 'Marcus Feld', role: 'Principal', focus: 'Operating model', capacity: 40 },
  { id: 'pr', name: 'Priya Raman', role: 'Senior Associate', focus: 'Finance transformation', capacity: 45 },
  { id: 'jv', name: 'Jonas Vogel', role: 'Senior Associate', focus: 'Integration management', capacity: 45 },
  { id: 'cd', name: 'Camille Duarte', role: 'Analytics Consultant', focus: 'Value analytics', capacity: 40 },
]

const INITIAL_WORKSTREAMS: Workstream[] = [
  {
    id: 'us-hq',
    name: 'US HQ Operating Model',
    client: 'Meridian US, Inc.',
    code: 'US-HQ',
    color: '#0369A1',
    billRate: 385,
    costRate: 224,
  },
  {
    id: 'dach-pmi',
    name: 'DACH Post-Merger Integration',
    client: 'Meridian DACH GmbH',
    code: 'DACH-PMI',
    color: '#047857',
    billRate: 340,
    costRate: 198,
  },
  {
    id: 'pf-gov',
    name: 'Portfolio Governance',
    client: 'Wert Group Portfolio',
    code: 'PF-GOV',
    color: '#B45309',
    billRate: 310,
    costRate: 190,
  },
]

const INITIAL_ALLOCATIONS: AllocationMap = {
  ew: { 'us-hq': 18, 'dach-pmi': 12, 'pf-gov': 8 },
  mf: { 'us-hq': 24, 'dach-pmi': 16, 'pf-gov': 4 },
  pr: { 'us-hq': 8, 'dach-pmi': 22, 'pf-gov': 12 },
  jv: { 'us-hq': 3, 'dach-pmi': 20, 'pf-gov': 14 },
  cd: { 'us-hq': 16, 'dach-pmi': 4, 'pf-gov': 16 },
}

function cloneAllocations(): AllocationMap {
  return Object.fromEntries(
    CONSULTANTS.map((consultant) => [consultant.id, { ...INITIAL_ALLOCATIONS[consultant.id] }]),
  )
}

function cloneWorkstreams(): Workstream[] {
  return INITIAL_WORKSTREAMS.map((workstream) => ({ ...workstream }))
}

function utilizationTone(utilization: number): {
  bar: string
  text: string
  label: string
  row: string
} {
  if (utilization > 100) {
    return { bar: 'bg-rose-500', text: 'text-rose-600', label: 'Over capacity', row: 'bg-rose-50/60' }
  }
  if (utilization >= 95) {
    return { bar: 'bg-amber-500', text: 'text-amber-600', label: 'Near capacity', row: 'bg-amber-50/40' }
  }
  if (utilization >= 80) {
    return { bar: 'bg-emerald-500', text: 'text-emerald-700', label: 'Healthy', row: '' }
  }
  return { bar: 'bg-steel', text: 'text-steel', label: 'Available', row: '' }
}

function balanceAllocations(current: AllocationMap): AllocationMap {
  const next: AllocationMap = {}
  CONSULTANTS.forEach((consultant) => {
    const row = { ...current[consultant.id] }
    const total = INITIAL_WORKSTREAMS.reduce((sum, workstream) => sum + (row[workstream.id] ?? 0), 0)
    if (total > consultant.capacity) {
      const scale = consultant.capacity / total
      let roundedTotal = 0
      INITIAL_WORKSTREAMS.forEach((workstream) => {
        const value = Math.floor((row[workstream.id] ?? 0) * scale * 2) / 2
        row[workstream.id] = value
        roundedTotal += value
      })
      let excess = Math.round((roundedTotal - consultant.capacity) * 2) / 2
      while (excess > 0) {
        const target = INITIAL_WORKSTREAMS.reduce((largest, workstream) =>
          (row[workstream.id] ?? 0) > (row[largest.id] ?? 0) ? workstream : largest,
        )
        if ((row[target.id] ?? 0) <= 0) break
        row[target.id] = Math.max(0, (row[target.id] ?? 0) - 0.5)
        excess = Math.round((excess - 0.5) * 2) / 2
      }
    }
    next[consultant.id] = row
  })
  return next
}

function AllocationControl({
  hours,
  capacity,
  mode,
  onChange,
  label,
}: {
  hours: number
  capacity: number
  mode: 'hours' | 'percent'
  onChange: (hours: number) => void
  label: string
}) {
  const step = mode === 'hours' ? 1 : (capacity * 5) / 100
  const inputStep = mode === 'hours' ? 0.5 : 5
  const displayValue = mode === 'hours' ? Number(hours.toFixed(1)) : Number(((hours / capacity) * 100).toFixed(1))

  const adjust = (direction: -1 | 1) => {
    onChange(Math.max(0, Math.min(capacity * 1.5, hours + direction * step)))
  }

  return (
    <div>
      <div className="flex items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => adjust(-1)}
          aria-label={`Decrease ${label}`}
          className="flex h-5 w-5 items-center justify-center rounded border border-slate-200 bg-white text-slate-400 transition hover:border-slate-300 hover:text-slate-700 disabled:opacity-30"
          disabled={hours <= 0}
        >
          <Minus className="h-3 w-3" />
        </button>
        <div className="relative">
          <input
            type="number"
            min="0"
            max={mode === 'hours' ? capacity * 1.5 : 150}
            step={inputStep}
            value={displayValue}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => {
              const value = Number(event.target.value)
              if (!Number.isFinite(value)) return
              onChange(mode === 'hours' ? value : (value / 100) * capacity)
            }}
            aria-label={`${label} allocation`}
            className={cn(
              'no-spinner h-6 rounded border border-transparent bg-transparent text-center font-mono text-[12px] font-medium tabular-nums text-ink transition hover:border-slate-200 focus:border-steel focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-100',
              mode === 'hours' ? 'w-11' : 'w-10',
            )}
          />
          <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 font-mono text-[9px] text-slate-400">
            {mode === 'hours' ? 'h' : '%'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => adjust(1)}
          aria-label={`Increase ${label}`}
          className="flex h-5 w-5 items-center justify-center rounded border border-slate-200 bg-white text-slate-400 transition hover:border-slate-300 hover:text-slate-700"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
      <p className="mt-1 text-center font-mono text-[9px] uppercase tracking-[0.03em] text-slate-400">
        {mode === 'hours' ? `${pct((hours / capacity) * 100, 0)} cap` : `${decimal(hours)} hrs`}
      </p>
    </div>
  )
}

export function StaffingTab({ notify }: { notify: Notify }) {
  const [allocations, setAllocations] = useState<AllocationMap>(cloneAllocations)
  const [workstreams, setWorkstreams] = useState<Workstream[]>(cloneWorkstreams)
  const [mode, setMode] = useState<'hours' | 'percent'>('hours')
  const [horizon, setHorizon] = useState<'week' | 'quarter'>('week')

  const multiplier = horizon === 'week' ? 1 : 13
  const horizonLabel = horizon === 'week' ? 'Weekly' : '13-week'

  const consultantTotals = useMemo(() => {
    const totals: Record<string, number> = {}
    CONSULTANTS.forEach((consultant) => {
      totals[consultant.id] = INITIAL_WORKSTREAMS.reduce(
        (sum, workstream) => sum + (allocations[consultant.id]?.[workstream.id] ?? 0),
        0,
      )
    })
    return totals
  }, [allocations])

  const workstreamTotals = useMemo(() => {
    const totals: Record<string, number> = {}
    INITIAL_WORKSTREAMS.forEach((workstream) => {
      totals[workstream.id] = CONSULTANTS.reduce(
        (sum, consultant) => sum + (allocations[consultant.id]?.[workstream.id] ?? 0),
        0,
      )
    })
    return totals
  }, [allocations])

  const totalCapacity = CONSULTANTS.reduce((sum, consultant) => sum + consultant.capacity, 0)
  const totalHours = Object.values(consultantTotals).reduce((sum, value) => sum + value, 0)
  const firmUtilization = (totalHours / totalCapacity) * 100

  const economics = useMemo(
    () =>
      workstreams.map((workstream) => {
        const hours = workstreamTotals[workstream.id] ?? 0
        const revenue = hours * workstream.billRate * multiplier
        const burn = hours * workstream.costRate * multiplier
        const margin = revenue - burn
        return {
          ...workstream,
          hours,
          revenue,
          burn,
          margin,
          marginPct: revenue !== 0 ? (margin / revenue) * 100 : 0,
        }
      }),
    [workstreams, workstreamTotals, multiplier],
  )

  const totalRevenue = economics.reduce((sum, item) => sum + item.revenue, 0)
  const totalBurn = economics.reduce((sum, item) => sum + item.burn, 0)
  const totalMargin = totalRevenue - totalBurn
  const blendedMargin = totalRevenue !== 0 ? (totalMargin / totalRevenue) * 100 : 0
  const blendedCostRate = totalHours !== 0 ? totalBurn / multiplier / totalHours : 0
  const blendedBillRate = totalHours !== 0 ? totalRevenue / multiplier / totalHours : 0

  const overallocated = CONSULTANTS.filter(
    (consultant) => (consultantTotals[consultant.id] ?? 0) > consultant.capacity,
  )
  const nearCapacity = CONSULTANTS.filter((consultant) => {
    const total = consultantTotals[consultant.id] ?? 0
    return total >= consultant.capacity * 0.95 && total <= consultant.capacity
  })
  const benchHours = CONSULTANTS.reduce(
    (sum, consultant) => sum + Math.max(0, consultant.capacity - (consultantTotals[consultant.id] ?? 0)),
    0,
  )

  const updateAllocation = (consultantId: string, workstreamId: string, nextHours: number) => {
    const clamped = Math.max(0, Math.min(80, Math.round(nextHours * 2) / 2))
    setAllocations((current) => ({
      ...current,
      [consultantId]: {
        ...current[consultantId],
        [workstreamId]: clamped,
      },
    }))
  }

  const updateRate = (workstreamId: string, field: 'billRate' | 'costRate', value: number) => {
    if (!Number.isFinite(value)) return
    setWorkstreams((current) =>
      current.map((workstream) =>
        workstream.id === workstreamId
          ? { ...workstream, [field]: Math.max(0, Math.min(2500, Math.round(value))) }
          : workstream,
      ),
    )
  }

  const handleReset = () => {
    setAllocations(cloneAllocations())
    setWorkstreams(cloneWorkstreams())
    setMode('hours')
    setHorizon('week')
    notify('Scenario restored', 'Allocations and workstream rate cards returned to the approved baseline.', 'info')
  }

  const handleBalance = () => {
    if (overallocated.length === 0) return
    setAllocations(balanceAllocations(allocations))
    notify(
      'Capacity balanced',
      `${overallocated.length} over-allocated practitioner${overallocated.length === 1 ? '' : 's'} scaled back within weekly capacity.`,
      'success',
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] tracking-[0.24em] text-steel">02</span>
            <span className="h-px w-7 bg-slate-300" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
              Engagement economics
            </span>
          </div>
          <h1 className="mt-3 font-serif text-[30px] leading-[1.1] tracking-[-0.02em] text-ink sm:text-[36px]">
            Staffing & Utilization Planner
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-6 text-slate-600">
            Balance delivery capacity across the active Meridian workstreams. Allocation changes update
            utilization, billed value, direct burn, and blended margin in real time.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-slate-500">
              Week 49 · w/c 30 Nov 2026
            </span>
          </div>
          <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-[0_1px_1px_rgba(15,23,42,0.03)]">
            {(['week', 'quarter'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setHorizon(option)}
                className={cn(
                  'rounded-md px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.08em] transition',
                  horizon === option
                    ? 'bg-ink text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700',
                )}
              >
                {option === 'week' ? 'Weekly' : '13-week'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Firm utilization"
          value={pct(firmUtilization)}
          detail={`${decimal(totalHours)} of ${num(totalCapacity)} weekly capacity hours`}
          icon={<Users className="h-3.5 w-3.5" />}
          tone={firmUtilization > 100 ? 'rose' : firmUtilization >= 90 ? 'amber' : 'emerald'}
        />
        <MetricCard
          label={`${horizonLabel} billed value`}
          value={usd(totalRevenue)}
          detail={`Blended sell rate ${usd(blendedBillRate)}/hr`}
          icon={<CircleDollarSign className="h-3.5 w-3.5" />}
          tone="steel"
        />
        <MetricCard
          label={`${horizonLabel} direct burn`}
          value={usd(totalBurn)}
          detail={`Blended cost rate ${usd(blendedCostRate)}/hr`}
          icon={<Clock className="h-3.5 w-3.5" />}
        />
        <MetricCard
          label="Blended gross margin"
          value={pct(blendedMargin)}
          detail={`${usd(totalMargin)} contribution · ${horizonLabel.toLowerCase()} basis`}
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          tone={blendedMargin >= 38 ? 'emerald' : 'amber'}
        />
      </div>

      <section className={cn(PANEL, 'overflow-hidden')} aria-label="Weekly capacity grid">
        <CardHeading
          title="Weekly capacity allocation"
          description="Allocate delivery hours across five practitioners and three active workstreams."
          icon={<Users className="h-3.5 w-3.5" />}
          actions={
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
              {(['hours', 'percent'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMode(option)}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.08em] transition',
                    mode === option
                      ? 'bg-slate-100 text-ink'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700',
                  )}
                >
                  {option === 'hours' ? 'Hours' : '% of capacity'}
                </button>
              ))}
            </div>
          }
        />

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/50 px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            {workstreams.map((workstream) => (
              <div key={workstream.id} className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: workstream.color }} />
                <span className="font-mono text-[9px] uppercase tracking-[0.06em] text-slate-500">
                  {workstream.code}
                </span>
              </div>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleBalance}
              disabled={overallocated.length === 0}
              title="Scale over-allocated practitioners back to capacity"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Balance to capacity
            </Button>
            <Button variant="ghost" size="sm" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          </div>
        </div>

        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[1110px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-white">
                <th scope="col" className="w-[230px] px-5 py-3 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Practitioner
                </th>
                {workstreams.map((workstream) => (
                  <th key={workstream.id} scope="col" className="min-w-[160px] px-3 py-3">
                    <div className="flex items-start gap-2">
                      <span
                        className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: workstream.color }}
                      />
                      <div>
                        <p className="font-mono text-[8px] uppercase tracking-[0.1em] text-slate-400">
                          {workstream.code}
                        </p>
                        <p className="mt-0.5 text-[10px] font-medium leading-4 text-slate-600">
                          {workstream.name}
                        </p>
                      </div>
                    </div>
                  </th>
                ))}
                <th scope="col" className="w-[92px] px-3 py-3 text-right text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Total
                </th>
                <th scope="col" className="w-[210px] px-5 py-3 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Utilization
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CONSULTANTS.map((consultant) => {
                const total = consultantTotals[consultant.id] ?? 0
                const utilization = (total / consultant.capacity) * 100
                const tone = utilizationTone(utilization)
                const over = total - consultant.capacity
                return (
                  <tr key={consultant.id} className={cn('transition-colors', tone.row || 'hover:bg-slate-50/60')}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-800 text-[10px] font-semibold text-white">
                          {initials(consultant.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-semibold text-ink">{consultant.name}</p>
                          <p className="mt-0.5 truncate text-[10px] text-slate-500">
                            {consultant.role} · {consultant.focus}
                          </p>
                          <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.05em] text-slate-400">
                            {consultant.capacity} hrs/week
                          </p>
                        </div>
                      </div>
                    </td>
                    {workstreams.map((workstream) => (
                      <td key={workstream.id} className="px-3 py-3 text-center">
                        <AllocationControl
                          hours={allocations[consultant.id]?.[workstream.id] ?? 0}
                          capacity={consultant.capacity}
                          mode={mode}
                          onChange={(nextHours) => updateAllocation(consultant.id, workstream.id, nextHours)}
                          label={`${consultant.name}, ${workstream.name}`}
                        />
                      </td>
                    ))}
                    <td className="px-3 py-3 text-right">
                      <p className="font-mono text-[12px] font-semibold tabular-nums text-ink">
                        {decimal(total)}
                      </p>
                      <p className="font-mono text-[9px] uppercase text-slate-400">hrs</p>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn('font-mono text-[11px] font-semibold tabular-nums', tone.text)}>
                          {pct(utilization)}
                        </span>
                        <span className="flex items-center gap-1 text-[9px] text-slate-400">
                          {utilization > 100 ? <AlertTriangle className="h-3 w-3 text-rose-500" /> : null}
                          {tone.label}
                        </span>
                      </div>
                      <div className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={cn('h-full rounded-full transition-all duration-300', tone.bar)}
                          style={{ width: `${Math.min(utilization, 100)}%` }}
                        />
                        <span className="absolute inset-y-0 left-[85%] w-px bg-slate-300" aria-hidden="true" />
                      </div>
                      <p className={cn('mt-1 font-mono text-[9px] tabular-nums', utilTranslation(over))}>
                        {over > 0
                          ? `${decimal(over)} hrs over capacity`
                          : `${decimal(Math.abs(over))} hrs available`}
                      </p>
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50/80">
              <tr>
                <td className="px-5 py-3 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Portfolio total
                </td>
                {workstreams.map((workstream) => (
                  <td key={workstream.id} className="px-3 py-3 text-center">
                    <p className="font-mono text-[12px] font-semibold tabular-nums text-ink">
                      {decimal(workstreamTotals[workstream.id] ?? 0)}
                    </p>
                    <p className="font-mono text-[9px] uppercase text-slate-400">hrs/week</p>
                  </td>
                ))}
                <td className="px-3 py-3 text-right">
                  <p className="font-mono text-[12px] font-semibold tabular-nums text-ink">{decimal(totalHours)}</p>
                  <p className="font-mono text-[9px] uppercase text-slate-400">hrs</p>
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-ink">
                      {pct(firmUtilization)}
                    </span>
                    <span className="font-mono text-[9px] uppercase text-slate-400">firm</span>
                  </div>
                  <div className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200/70">
                    <div
                      className="h-full rounded-full bg-ink transition-all duration-300"
                      style={{ width: `${Math.min(firmUtilization, 100)}%` }}
                    />
                    <span className="absolute inset-y-0 left-[85%] w-px bg-slate-400" aria-hidden="true" />
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/60 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {overallocated.map((consultant) => (
              <div key={consultant.id} className="flex items-center gap-1.5 text-[11px] text-rose-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>
                  {consultant.name.split(' ')[0]} {decimal((consultantTotals[consultant.id] ?? 0) - consultant.capacity)}{' '}
                  hrs over capacity
                </span>
              </div>
            ))}
            {nearCapacity.map((consultant) => (
              <div key={consultant.id} className="flex items-center gap-1.5 text-[11px] text-amber-700">
                <Info className="h-3.5 w-3.5" />
                <span>{consultant.name.split(' ')[0]} at {pct(((consultantTotals[consultant.id] ?? 0) / consultant.capacity) * 100)}</span>
              </div>
            ))}
            {overallocated.length === 0 && nearCapacity.length === 0 ? (
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>All practitioners within the target utilization band.</span>
              </div>
            ) : null}
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>{decimal(benchHours)} bench hours available</span>
            </div>
          </div>
          <p className="font-mono text-[9px] uppercase tracking-[0.05em] text-slate-400">
            85% target marker shown on each utilization bar
          </p>
        </div>
      </section>

      <section aria-label="Workstream economics">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-serif text-xl tracking-[-0.01em] text-ink">Workstream economics</h2>
            <p className="mt-1 text-xs text-slate-500">
              Rate-card inputs update billed value, burn, and margin instantly.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={horizon === 'week' ? 'steel' : 'navy'} dot>
              {horizon === 'week' ? 'Weekly view' : '13-week projection'}
            </Badge>
            <Badge tone="slate">100% realization</Badge>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {economics.map((workstream) => (
            <article key={workstream.id} className={cn(PANEL, 'relative overflow-hidden p-5')}>
              <span
                className="absolute inset-x-0 top-0 h-[3px]"
                style={{ backgroundColor: workstream.color }}
              />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-400">
                    {workstream.code} · {workstream.client}
                  </p>
                  <h3 className="mt-1.5 text-[13px] font-semibold leading-5 text-ink">{workstream.name}</h3>
                </div>
                <Badge tone="slate">{decimal(workstream.hours)} hrs</Badge>
              </div>

              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.1em] text-slate-400">
                    {horizonLabel} billed value
                  </p>
                  <p className="mt-1 font-serif text-[26px] leading-none tracking-[-0.02em] tabular-nums text-ink">
                    {usd(workstream.revenue)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] uppercase tracking-[0.1em] text-slate-400">Gross margin</p>
                  <p
                    className={cn(
                      'mt-1 font-mono text-sm font-semibold tabular-nums',
                      workstream.marginPct >= 38 ? 'text-emerald-700' : 'text-amber-700',
                    )}
                  >
                    {pct(workstream.marginPct)}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-b border-slate-100 pb-3 text-[11px] text-slate-500">
                <span>Direct burn {usd(workstream.burn)}</span>
                <span className="font-mono tabular-nums text-slate-600">{usd(workstream.margin)} margin</span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor={`bill-${workstream.id}`}
                    className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400"
                  >
                    Bill rate
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] text-slate-400">
                      $
                    </span>
                    <input
                      id={`bill-${workstream.id}`}
                      type="number"
                      min="0"
                      max="2500"
                      step="5"
                      value={workstream.billRate}
                      onChange={(event) => updateRate(workstream.id, 'billRate', Number(event.target.value))}
                      className="h-8 w-full rounded-md border border-slate-200 bg-slate-50/60 pl-6 pr-8 font-mono text-[11px] tabular-nums text-ink transition focus:border-steel focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-100"
                    />
                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[9px] text-slate-400">
                      /hr
                    </span>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor={`cost-${workstream.id}`}
                    className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400"
                  >
                    Delivery cost
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] text-slate-400">
                      $
                    </span>
                    <input
                      id={`cost-${workstream.id}`}
                      type="number"
                      min="0"
                      max="2500"
                      step="5"
                      value={workstream.costRate}
                      onChange={(event) => updateRate(workstream.id, 'costRate', Number(event.target.value))}
                      className="h-8 w-full rounded-md border border-slate-200 bg-slate-50/60 pl-6 pr-8 font-mono text-[11px] tabular-nums text-ink transition focus:border-steel focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-100"
                    />
                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[9px] text-slate-400">
                      /hr
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-3 flex flex-col justify-between gap-2 px-1 sm:flex-row sm:items-center">
          <p className="text-[10px] leading-4 text-slate-400">
            Utilization is measured against weekly delivery capacity. Projection assumes 100% realization
            and 13 billable weeks in the quarter.
          </p>
          <p className="font-mono text-[9px] uppercase tracking-[0.06em] text-slate-400">
            Target utilization band 80–90%
          </p>
        </div>
      </section>
    </div>
  )
}

function utilTranslation(over: number): string {
  if (over > 0) return 'text-rose-600'
  if (over > -2) return 'text-amber-600'
  return 'text-slate-400'
}
