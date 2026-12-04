import type {
  AuditEvent,
  AuditSeverity,
  CurrencyHint,
  LocaleHint,
  NormalizationStats,
  NormalizedRecord,
} from './types'

type HeaderField =
  | 'businessUnit'
  | 'country'
  | 'region'
  | 'workstream'
  | 'period'
  | 'revenue'
  | 'cost'
  | 'status'
  | 'sourceSystem'

interface ParsedRow {
  cells: string[]
  line: number
}

interface HeaderMatch {
  index: number
  score: number
  mapping: Partial<Record<HeaderField, number>>
  fields: HeaderField[]
}

interface NormalizeOptions {
  localeHint: LocaleHint
  currencyHint: CurrencyHint
  fxRate: number
  sourceSystem?: string
}

export interface NormalizationAnalysis {
  records: NormalizedRecord[]
  audit: AuditEvent[]
  stats: NormalizationStats
  cleanedCsv: string
  cleanedJson: string
  delimiter: string
  inputCurrency: 'EUR' | 'USD'
}

const HEADER_ALIASES: Record<HeaderField, string[]> = {
  businessUnit: [
    'business unit',
    'businessunit',
    'business',
    'bu',
    'division',
    'segment',
    'kostenstelle',
    'cost center',
    'cost centre',
    'costcenter',
    'entity',
    'operating unit',
  ],
  country: ['country', 'land', 'nation', 'country code'],
  region: ['region', 'market', 'territory', 'gebiet', 'sales region', 'geography'],
  workstream: [
    'workstream',
    'work stream',
    'service line',
    'leistungsbereich',
    'practice',
    'engagement',
    'project',
    'program',
  ],
  period: [
    'period',
    'date',
    'close date',
    'closing date',
    'booking date',
    'buchungsdatum',
    'posting date',
    'transaction date',
    'month',
    'periode',
  ],
  revenue: [
    'revenue',
    'gross revenue',
    'net revenue',
    'umsatz',
    'sales',
    'turnover',
    'revenue amount',
    'total revenue',
  ],
  cost: [
    'cost',
    'costs',
    'direct cost',
    'direct costs',
    'expense',
    'expenses',
    'aufwand',
    'kosten',
    'delivery cost',
    'total cost',
  ],
  status: ['status', 'state', 'review status', 'engagement status', 'posting status'],
  sourceSystem: ['source system', 'source', 'system', 'quelle', 'source application'],
}

const HEADER_FIELDS = Object.keys(HEADER_ALIASES) as HeaderField[]

const NOTE_PATTERN =
  /^(#|\*|note\b|notes\b|source\b|quelle\b|hinweis\b|disclaimer\b|prepared\b|confidential\b|vertraulich\b|end of\b|report\b|client\b|generated\b|file\b|exported\b)/i

const TOTAL_PATTERN =
  /^(total\b|grand total\b|gesamt\b|summenzeile\b|summe\b|subtotal\b|kontrolle\b|control total\b)/i

const BUSINESS_UNIT_RULES: Array<[RegExp, string]> = [
  [/financial|finanz/i, 'Financial Services'],
  [/advisory|beratung/i, 'Advisory'],
  [/industr|manufactur|maschinenbau/i, 'Industrials'],
  [/health|gesundheit|pharma|life science/i, 'Healthcare & Life Sciences'],
  [/technology|technologie|software|digital|tech\b/i, 'Technology'],
  [/energy|energie|utilit|versorg/i, 'Energy & Utilities'],
  [/consumer|konsum|retail|einzelhandel/i, 'Consumer & Retail'],
  [/public sector|government|offentliche|behorde/i, 'Public Sector'],
  [/corporate service|corporate|konzern|holding|headquarter/i, 'Corporate Services'],
  [/us commercial|commercial/i, 'US Commercial'],
  [/private equity|beteiligung/i, 'Private Equity'],
]

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function titleCase(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/\b[a-z]/g, (match) => match.toUpperCase())
}

function splitDelimited(text: string, delimiter: string): ParsedRow[] {
  const rows: ParsedRow[] = []
  let cells: string[] = []
  let field = ''
  let inQuotes = false
  let line = 1
  let rowLine = 1

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]

    if (inQuotes) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"'
          index += 1
        } else {
          inQuotes = false
        }
      } else {
        field += character
        if (character === '\n') line += 1
      }
      continue
    }

    if (character === '"') {
      inQuotes = true
    } else if (character === delimiter) {
      cells.push(field)
      field = ''
    } else if (character === '\n') {
      cells.push(field)
      rows.push({ cells, line: rowLine })
      cells = []
      field = ''
      line += 1
      rowLine = line
    } else if (character !== '\r') {
      field += character
    }
  }

  if (field.length > 0 || cells.length > 0) {
    cells.push(field)
    rows.push({ cells, line: rowLine })
  }

  return rows
}

function resolveHeaderField(value: string): HeaderField | null {
  const normalized = normalizeToken(value)
  if (!normalized) return null

  for (const field of HEADER_FIELDS) {
    if (HEADER_ALIASES[field].includes(normalized)) return field
  }

  const stripped = normalized
    .replace(/\b(eur|usd|gbp|chf|amount|amt)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  for (const field of HEADER_FIELDS) {
    if (HEADER_ALIASES[field].includes(stripped)) return field
  }

  return null
}

function mapHeader(cells: string[]): HeaderMatch {
  const mapping: Partial<Record<HeaderField, number>> = {}
  const fields: HeaderField[] = []

  cells.forEach((cell, index) => {
    const field = resolveHeaderField(cell)
    if (field && mapping[field] === undefined) {
      mapping[field] = index
      fields.push(field)
    }
  })

  return { index: -1, score: fields.length, mapping, fields }
}

function findHeaderRow(rows: ParsedRow[]): HeaderMatch | null {
  let best: HeaderMatch | null = null
  const searchLimit = Math.min(rows.length, 15)

  for (let index = 0; index < searchLimit; index += 1) {
    const candidate = mapHeader(rows[index].cells)
    if (candidate.score < 2) continue
    if (!best || candidate.score > best.score) {
      best = { ...candidate, index }
    }
  }

  return best
}

function delimiterLabel(delimiter: string): string {
  if (delimiter === '\t') return 'tab'
  if (delimiter === ';') return 'semicolon'
  return 'comma'
}

export function delimiterName(delimiter: string): string {
  return delimiterLabel(delimiter)
}

function detectDelimiter(text: string): string {
  let bestDelimiter = ','
  let bestScore = -1

  for (const candidate of [';', '\t', ',']) {
    const rows = splitDelimited(text, candidate)
    const header = findHeaderRow(rows)
    const modal = new Map<number, number>()
    rows.forEach((row) => {
      const count = row.cells.filter((cell) => cell.trim().length > 0).length
      if (count > 1) modal.set(count, (modal.get(count) ?? 0) + 1)
    })
    let consistency = 0
    modal.forEach((frequency, count) => {
      consistency = Math.max(consistency, frequency * Math.log2(count + 1))
    })

    const score = (header?.score ?? 0) * 20 + consistency
    if (score > bestScore) {
      bestScore = score
      bestDelimiter = candidate
    }
  }

  return bestDelimiter
}

function detectInputCurrency(text: string, hint: CurrencyHint): 'EUR' | 'USD' {
  if (hint !== 'auto') return hint
  const euroSignals = (text.match(/€/g)?.length ?? 0) + (text.match(/\bEUR\b/gi)?.length ?? 0)
  const dollarSignals = (text.match(/\$/g)?.length ?? 0) + (text.match(/\bUSD\b/gi)?.length ?? 0)
  return euroSignals > dollarSignals ? 'EUR' : 'USD'
}

function parseAmount(raw: string, locale: 'de' | 'en'): number | null {
  const original = raw.trim()
  if (!original) return null

  const isParenthesized = /^\(.*\)$/.test(original)
  let value = original
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/[€$£]/g, '')
    .replace(/\b(EUR|USD|GBP|CHF)\b/gi, '')
    .replace(/[’']/g, '')
    .replace(/[^\d.,-]/g, '')
    .trim()

  if (!value) return null

  const negative = isParenthesized || value.includes('-')
  value = value.replace(/-/g, '')
  if (!value) return null

  const lastComma = value.lastIndexOf(',')
  const lastDot = value.lastIndexOf('.')
  let normalized = value

  if (lastComma >= 0 && lastDot >= 0) {
    normalized =
      lastComma > lastDot
        ? value.replace(/\./g, '').replace(',', '.')
        : value.replace(/,/g, '')
  } else if (lastComma >= 0) {
    const segments = value.split(',')
    const lastSegment = segments[segments.length - 1]
    const looksGrouped =
      segments.length > 2
        ? segments.slice(1).every((segment) => segment.length === 3)
        : lastSegment.length === 3 && locale === 'en'
    normalized = looksGrouped ? value.replace(/,/g, '') : value.replace(',', '.')
  } else if (lastDot >= 0) {
    const segments = value.split('.')
    const lastSegment = segments[segments.length - 1]
    const looksGrouped = segments.length > 2 && segments.slice(1).every((segment) => segment.length === 3)
    normalized = looksGrouped && lastSegment.length === 3 ? value.replace(/\./g, '') : value
  }

  const parsed = Number(normalized)
  if (!Number.isFinite(parsed)) return null
  return negative ? -parsed : parsed
}

function toIsoDate(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function parseDate(raw: string, locale: 'de' | 'en'): string | null {
  const value = raw.trim()
  if (!value) return null

  const isoMatch = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (isoMatch) {
    return toIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]))
  }

  const dottedMatch = value.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/)
  if (dottedMatch && value.includes('.')) {
    return toIsoDate(Number(dottedMatch[3]), Number(dottedMatch[2]), Number(dottedMatch[1]))
  }

  if (dottedMatch) {
    const first = Number(dottedMatch[1])
    const second = Number(dottedMatch[2])
    if (first > 12) return toIsoDate(Number(dottedMatch[3]), second, first)
    if (second > 12) return toIsoDate(Number(dottedMatch[3]), first, second)
    return locale === 'de'
      ? toIsoDate(Number(dottedMatch[3]), second, first)
      : toIsoDate(Number(dottedMatch[3]), first, second)
  }

  const dashedMatch = value.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/)
  if (dashedMatch) {
    return locale === 'de'
      ? toIsoDate(Number(dashedMatch[3]), Number(dashedMatch[2]), Number(dashedMatch[1]))
      : toIsoDate(Number(dashedMatch[3]), Number(dashedMatch[1]), Number(dashedMatch[2]))
  }

  return null
}

function canonicalBusinessUnit(raw: string): string {
  const withoutCode = raw.replace(/^\s*\d{3,6}\s*[–—\-:]\s*/, '').trim()
  if (!withoutCode) return 'Unassigned'
  for (const [pattern, canonical] of BUSINESS_UNIT_RULES) {
    if (pattern.test(withoutCode)) return canonical
  }
  return titleCase(withoutCode)
}

function canonicalRegion(raw: string): string {
  const value = normalizeToken(raw)
  if (!value) return 'Unassigned'

  if (
    value.includes('north america') ||
    /^na[\s-]/i.test(value) ||
    value === 'na' ||
    /^us[\s-]/i.test(value) ||
    value === 'us' ||
    value === 'usa' ||
    value.includes('united states')
  ) {
    if (value.includes('east') || value.includes('northeast')) return 'North America — East'
    if (value.includes('west')) return 'North America — West'
    if (value.includes('central') || value.includes('midwest')) return 'North America — Central'
    return 'North America'
  }

  if (
    value.includes('dach') ||
    value.includes('germany') ||
    value.includes('deutschland') ||
    value.includes('austria') ||
    value.includes('osterreich') ||
    value.includes('switzerland') ||
    value.includes('schweiz') ||
    value.includes('zentraleuropa') ||
    ['de', 'at', 'ch'].includes(value)
  ) {
    return 'DACH'
  }

  if (value.includes('nordic')) return 'Nordics'
  if (value.includes('united kingdom') || value.includes('uk') || value.includes('london')) {
    return 'UK & Ireland'
  }
  if (value.includes('emea') || value === 'europe') return 'EMEA'
  if (value.includes('apac') || value.includes('asia')) return 'APAC'
  if (value.includes('latam') || value.includes('latin america')) return 'LATAM'
  return titleCase(raw)
}

function canonicalWorkstream(raw: string, region: string): string {
  const value = normalizeToken(raw)
  if (!value) return 'Unspecified'
  if (value.includes('post merger') || value.includes('postmerger') || value.includes('pmi')) {
    return 'DACH Post-Merger Integration'
  }
  if (value.includes('us hq')) return 'US HQ Operating Model'
  if (value.includes('operating model') && region.startsWith('North America')) {
    return 'US HQ Operating Model'
  }
  if (value.includes('portfolio') || value.includes('governance')) return 'Portfolio Governance'
  if (value === 'integration' || value.includes('integration')) return 'DACH Post-Merger Integration'
  return titleCase(raw)
}

function canonicalStatus(raw: string): string {
  const value = normalizeToken(raw)
  if (!value) return 'Unspecified'
  if (value === 'active' || value === 'live') return 'Active'
  if (value.includes('review') || value === 'pending review') return 'Review'
  if (value === 'closed' || value === 'complete' || value === 'completed') return 'Closed'
  if (value === 'pending') return 'Pending'
  if (value === 'hold' || value === 'on hold') return 'On Hold'
  return titleCase(raw)
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function csvCell(value: string | number): string {
  const stringValue = String(value)
  if (/[",\n\r]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`
  }
  return stringValue
}

function buildCsv(records: NormalizedRecord[]): string {
  const header = [
    'record_id',
    'business_unit',
    'region',
    'workstream',
    'period',
    'revenue_usd',
    'cost_usd',
    'margin_usd',
    'margin_pct',
    'status',
    'source_system',
    'flags',
  ]

  const lines = records.map((record) =>
    [
      record.id,
      record.businessUnit,
      record.region,
      record.workstream,
      record.period,
      record.revenueUSD.toFixed(2),
      record.costUSD.toFixed(2),
      record.marginUSD.toFixed(2),
      record.marginPct.toFixed(2),
      record.status,
      record.sourceSystem,
      record.flags.join('; '),
    ]
      .map(csvCell)
      .join(','),
  )

  return [header.join(','), ...lines].join('\n')
}

export function analyzeExport(text: string, options: NormalizeOptions): NormalizationAnalysis {
  if (!text.trim()) {
    throw new Error('The source payload is empty. Add a delimited export before running normalization.')
  }

  const delimiter = detectDelimiter(text)
  const rows = splitDelimited(text, delimiter)
  const header = findHeaderRow(rows)

  if (!header) {
    throw new Error(
      'A header row could not be identified. Include columns for business unit, region, workstream, date, revenue, and cost.',
    )
  }

  const missingRequired = (['period', 'revenue', 'cost'] as HeaderField[]).filter(
    (field) => header.mapping[field] === undefined,
  )
  if (missingRequired.length > 0) {
    const label = missingRequired.includes('period')
      ? 'date'
      : missingRequired.includes('revenue')
        ? 'revenue'
        : 'cost'
    throw new Error(
      `The export is missing a recognized ${label} column. Detected headers: ${rows[header.index].cells
        .map((cell) => cell.trim())
        .filter(Boolean)
        .join(', ')}.`,
    )
  }

  const inputCurrency = detectInputCurrency(text, options.currencyHint)
  const numberLocale: 'de' | 'en' =
    options.localeHint === 'auto'
      ? delimiter === ';' || inputCurrency === 'EUR'
        ? 'de'
        : 'en'
      : options.localeHint

  const audit: AuditEvent[] = []
  let auditSequence = 0
  const addAudit = (
    category: AuditEvent['category'],
    severity: AuditSeverity,
    title: string,
    detail: string,
    count?: number,
  ) => {
    auditSequence += 1
    audit.push({ id: `audit-${auditSequence}`, category, severity, title, detail, count })
  }

  const leadingRows = header.index
  const bodyRows = rows.slice(header.index + 1)
  let blankRows = 0
  let noteRows = 0
  let totalRows = 0
  let dataRows = 0
  let datesStandardized = 0
  let amountFieldsNormalized = 0
  let eurFieldsConverted = 0
  let regionsUnified = 0
  let businessUnitsUnified = 0
  const quarantine: Array<{ line: number; reason: string }> = []
  const regionVariants = new Map<string, string>()
  const businessUnitVariants = new Map<string, string>()
  const workstreamVariants = new Map<string, string>()
  const dedupeKeys = new Set<string>()
  const normalizedRecords: NormalizedRecord[] = []
  let duplicatesMerged = 0

  const getCell = (cells: string[], field: HeaderField): string => {
    const index = header.mapping[field]
    if (index === undefined) return ''
    return (cells[index] ?? '').trim()
  }

  for (const row of bodyRows) {
    const nonEmpty = row.cells.map((cell) => cell.trim()).filter(Boolean)

    if (nonEmpty.length === 0) {
      blankRows += 1
      continue
    }

    const firstCell = nonEmpty[0]
    if (TOTAL_PATTERN.test(firstCell)) {
      totalRows += 1
      continue
    }
    if (NOTE_PATTERN.test(firstCell) || nonEmpty.length === 1) {
      noteRows += 1
      continue
    }

    dataRows += 1

    const periodRaw = getCell(row.cells, 'period')
    const revenueRaw = getCell(row.cells, 'revenue')
    const costRaw = getCell(row.cells, 'cost')

    if (!periodRaw) {
      quarantine.push({ line: row.line, reason: 'missing booking date' })
      continue
    }

    const dateIso = parseDate(periodRaw, numberLocale)
    if (!dateIso) {
      quarantine.push({ line: row.line, reason: `invalid booking date “${periodRaw}”` })
      continue
    }

    const revenue = revenueRaw ? parseAmount(revenueRaw, numberLocale) : 0
    const cost = costRaw ? parseAmount(costRaw, numberLocale) : 0
    if (revenue === null || cost === null) {
      quarantine.push({
        line: row.line,
        reason: `unparseable amount ${revenue === null ? `“${revenueRaw}”` : `“${costRaw}”`}`,
      })
      continue
    }

    const businessUnitRaw = getCell(row.cells, 'businessUnit')
    const regionRaw = getCell(row.cells, 'region') || getCell(row.cells, 'country')
    const workstreamRaw = getCell(row.cells, 'workstream')
    const statusRaw = getCell(row.cells, 'status')

    const businessUnit = canonicalBusinessUnit(businessUnitRaw)
    const region = canonicalRegion(regionRaw)
    const workstream = canonicalWorkstream(workstreamRaw, region)
    const status = canonicalStatus(statusRaw)
    const sourceSystem = getCell(row.cells, 'sourceSystem') || options.sourceSystem || 'Client export'

    if (businessUnitRaw && businessUnitRaw.toLowerCase() !== businessUnit.toLowerCase()) {
      businessUnitsUnified += 1
      businessUnitVariants.set(businessUnitRaw, businessUnit)
    }
    if (regionRaw && normalizeToken(regionRaw) !== normalizeToken(region)) {
      regionsUnified += 1
      regionVariants.set(regionRaw, region)
    }
    if (workstreamRaw && normalizeToken(workstreamRaw) !== normalizeToken(workstream)) {
      workstreamVariants.set(workstreamRaw, workstream)
    }

    const flags: string[] = []
    if (!regionRaw) flags.push('Region unassigned')
    if (!workstreamRaw) flags.push('Workstream unspecified')
    if (!businessUnitRaw) flags.push('Business unit unassigned')

    let revenueUSD = revenue
    let costUSD = cost
    if (inputCurrency === 'EUR') {
      revenueUSD = revenue * options.fxRate
      costUSD = cost * options.fxRate
      if (revenueRaw) eurFieldsConverted += 1
      if (costRaw) eurFieldsConverted += 1
    }
    revenueUSD = round2(revenueUSD)
    costUSD = round2(costUSD)

    if (revenueRaw) amountFieldsNormalized += 1
    if (costRaw) amountFieldsNormalized += 1
    if (periodRaw !== dateIso) {
      datesStandardized += 1
    }

    const marginUSD = round2(revenueUSD - costUSD)
    const marginPct = revenueUSD !== 0 ? round2((marginUSD / revenueUSD) * 100) : 0

    if (marginUSD < 0) flags.push('Negative margin')
    if (revenueUSD === 0 && costUSD > 0) flags.push('No revenue booked')
    if (!costRaw) flags.push('Cost not reported')

    const dedupeKey = [
      businessUnit,
      region,
      workstream,
      dateIso,
      revenueUSD.toFixed(2),
      costUSD.toFixed(2),
      status,
      sourceSystem,
    ].join('|')

    if (dedupeKeys.has(dedupeKey)) {
      duplicatesMerged += 1
      continue
    }
    dedupeKeys.add(dedupeKey)

    normalizedRecords.push({
      id: '',
      businessUnit,
      region,
      workstream,
      period: dateIso,
      revenueUSD,
      costUSD,
      marginUSD,
      marginPct,
      status,
      sourceSystem,
      flags,
    })
  }

  const records = normalizedRecords.map((record, index) => ({
    ...record,
    id: `WG-${String(index + 1).padStart(4, '0')}`,
  }))

  if (records.length === 0) {
    throw new Error(
      'No commercial postings survived validation. Confirm that the date and amount columns contain parseable values.',
    )
  }

  const footnoteRows = blankRows + noteRows + totalRows
  const rowsRemoved = leadingRows + footnoteRows
  const flaggedRecords = records.filter((record) => record.flags.length > 0).length
  const negativeMarginRecords = records.filter((record) => record.flags.includes('Negative margin'))
  const unassignedRegionRecords = records.filter((record) => record.flags.includes('Region unassigned'))
  const stats: NormalizationStats = {
    dataRows,
    cleanRows: records.length,
    rowsRemoved,
    duplicatesMerged,
    datesStandardized,
    amountFieldsNormalized,
    eurFieldsConverted,
    regionsUnified,
    businessUnitsUnified,
    anomalies: quarantine.length + flaggedRecords,
  }

  const totals = records.reduce(
    (accumulator, record) => {
      accumulator.revenue += record.revenueUSD
      accumulator.cost += record.costUSD
      accumulator.margin += record.marginUSD
      return accumulator
    },
    { revenue: 0, cost: 0, margin: 0 },
  )

  addAudit(
    'structure',
    'info',
    'Tabular structure resolved',
    `${leadingRows} preamble row${leadingRows === 1 ? '' : 's'} skipped. Header mapped on line ${rows[header.index].line} using ${delimiterLabel(delimiter)} delimiters.`,
    leadingRows,
  )

  addAudit(
    'structure',
    'info',
    'Footer noise removed',
    `${blankRows} spacer row${blankRows === 1 ? '' : 's'}, ${noteRows} note line${noteRows === 1 ? '' : 's'}, and ${totalRows} control total${totalRows === 1 ? '' : 's'} excluded from the ledger.`,
    footnoteRows,
  )

  addAudit(
    'dates',
    'info',
    'Date conventions standardized',
    `${datesStandardized} booking date${datesStandardized === 1 ? '' : 's'} converted to ISO 8601. Source convention: ${
      numberLocale === 'de' ? 'European day-first notation' : 'US month-first notation'
    }.`,
    datesStandardized,
  )

  addAudit(
    'currency',
    'info',
    'Amount notation reconciled',
    `${amountFieldsNormalized} amount field${amountFieldsNormalized === 1 ? '' : 's'} parsed after removing currency symbols and thousands separators. Rightmost decimal separator applied.`,
    amountFieldsNormalized,
  )

  addAudit(
    'currency',
    inputCurrency === 'EUR' ? 'warning' : 'info',
    inputCurrency === 'EUR' ? 'EUR translated to USD' : 'USD ledger confirmed',
    inputCurrency === 'EUR'
      ? `${eurFieldsConverted} EUR-denominated fields translated at ${options.fxRate.toFixed(4)}. Every reported amount is now in USD.`
      : 'Source amounts identified as USD. No FX translation was required.',
    inputCurrency === 'EUR' ? eurFieldsConverted : undefined,
  )

  addAudit(
    'geography',
    'info',
    'Region hierarchy standardized',
    regionVariants.size > 0
      ? `${regionsUnified} regional label${regionsUnified === 1 ? '' : 's'} mapped to the master hierarchy: ${Array.from(
          regionVariants.entries(),
        )
          .slice(0, 4)
          .map(([from, to]) => `“${from}” → ${to}`)
          .join(' · ')}${regionVariants.size > 4 ? ` · +${regionVariants.size - 4} more` : ''}.`
      : 'All regional labels already conform to the engagement master hierarchy.',
    regionsUnified,
  )

  addAudit(
    'model',
    'info',
    'Business unit master data applied',
    businessUnitVariants.size > 0
      ? `${businessUnitsUnified} cost-centre label${businessUnitsUnified === 1 ? '' : 's'} mapped to canonical business units: ${Array.from(
          businessUnitVariants.entries(),
        )
          .slice(0, 4)
          .map(([from, to]) => `“${from}” → ${to}`)
          .join(' · ')}${businessUnitVariants.size > 4 ? ` · +${businessUnitVariants.size - 4} more` : ''}.`
      : 'Business unit labels already conform to the engagement master data standard.',
    businessUnitsUnified,
  )

  addAudit(
    'model',
    'info',
    'Workstream taxonomy mapped',
    workstreamVariants.size > 0
      ? `${workstreamVariants.size} engagement label variant${workstreamVariants.size === 1 ? '' : 's'} reconciled: ${Array.from(
          workstreamVariants.entries(),
        )
          .slice(0, 3)
          .map(([from, to]) => `“${from}” → ${to}`)
          .join(' · ')}.`
      : 'Workstream labels already conform to the engagement taxonomy.',
    workstreamVariants.size,
  )

  addAudit(
    'duplicates',
    duplicatesMerged > 0 ? 'warning' : 'info',
    'Duplicate postings reviewed',
    duplicatesMerged > 0
      ? `${duplicatesMerged} duplicate posting${duplicatesMerged === 1 ? '' : 's'} collapsed after canonicalizing region, workstream, date, and amount fields. One source-of-record retained per posting.`
      : 'No duplicate postings were detected in the source export.',
    duplicatesMerged,
  )

  if (quarantine.length > 0) {
    addAudit(
      'validation',
      'warning',
      'Postings quarantined',
      `${quarantine.length} row${quarantine.length === 1 ? '' : 's'} withheld from the clean ledger: ${quarantine
        .slice(0, 3)
        .map((item) => `line ${item.line} (${item.reason})`)
        .join('; ')}.`,
      quarantine.length,
    )
  }

  if (negativeMarginRecords.length > 0) {
    addAudit(
      'validation',
      'warning',
      'Negative margin flagged',
      `${negativeMarginRecords.length} retained posting${negativeMarginRecords.length === 1 ? '' : 's'} reported direct cost above revenue (${negativeMarginRecords
        .slice(0, 3)
        .map((record) => record.id)
        .join(', ')}). Included with exception marker for controller review.`,
      negativeMarginRecords.length,
    )
  }

  if (unassignedRegionRecords.length > 0) {
    addAudit(
      'validation',
      'warning',
      'Region unassigned',
      `${unassignedRegionRecords.length} posting${unassignedRegionRecords.length === 1 ? '' : 's'} arrived without a region label. Assigned to “Unassigned” pending owner confirmation.`,
      unassignedRegionRecords.length,
    )
  }

  if (quarantine.length === 0 && flaggedRecords === 0) {
    addAudit(
      'validation',
      'info',
      'No anomaly conditions detected',
      'All postings passed date, amount, and master-data validation.',
      0,
    )
  }

  addAudit(
    'model',
    'info',
    'Governed ledger assembled',
    `${records.length} distinct postings retained across ${new Set(records.map((record) => record.region)).size} regions and ${new Set(records.map((record) => record.businessUnit)).size} business units. Ledger is ready for publication and downstream analysis.`,
    records.length,
  )

  const cleanedCsv = buildCsv(records)
  const cleanedJson = JSON.stringify(
    {
      dataset: 'Wert Group normalized engagement ledger',
      generated_at: new Date().toISOString(),
      source_system: options.sourceSystem ?? 'Client export',
      input_currency: inputCurrency,
      reporting_currency: 'USD',
      fx_rate_eur_usd: inputCurrency === 'EUR' ? options.fxRate : null,
      record_count: records.length,
      totals: {
        revenue_usd: round2(totals.revenue),
        cost_usd: round2(totals.cost),
        margin_usd: round2(totals.margin),
      },
      cleaning: {
        source_rows: dataRows,
        rows_removed: rowsRemoved,
        duplicates_merged: duplicatesMerged,
        dates_standardized: datesStandardized,
        anomalies_flagged: stats.anomalies,
      },
      records,
    },
    null,
    2,
  )

  return {
    records,
    audit,
    stats,
    cleanedCsv,
    cleanedJson,
    delimiter,
    inputCurrency,
  }
}

export function lineCount(text: string): number {
  return text.split(/\r?\n/).length
}

export function sourceDateConvention(presetKey: string): string {
  if (presetKey === 'dach') return 'DD.MM.YYYY'
  if (presetKey === 'us') return 'MM/DD/YYYY'
  return 'Auto-detected'
}

