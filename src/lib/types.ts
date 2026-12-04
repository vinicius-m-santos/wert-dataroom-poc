export type TabKey = 'normalizer' | 'staffing' | 'dataroom'

export type ConfidentialityTier = 'Board Restricted' | 'Workstream Shared'

export interface NormalizedRecord {
  id: string
  businessUnit: string
  region: string
  workstream: string
  period: string
  revenueUSD: number
  costUSD: number
  marginUSD: number
  marginPct: number
  status: string
  sourceSystem: string
  flags: string[]
}

export type AuditCategory =
  | 'structure'
  | 'duplicates'
  | 'dates'
  | 'currency'
  | 'geography'
  | 'validation'
  | 'model'

export type AuditSeverity = 'info' | 'warning' | 'critical'

export interface AuditEvent {
  id: string
  category: AuditCategory
  severity: AuditSeverity
  title: string
  detail: string
  count?: number
}

export interface NormalizationStats {
  dataRows: number
  cleanRows: number
  rowsRemoved: number
  duplicatesMerged: number
  datesStandardized: number
  amountFieldsNormalized: number
  eurFieldsConverted: number
  regionsUnified: number
  businessUnitsUnified: number
  anomalies: number
}

export interface NormalizationRun {
  id: string
  presetKey: string
  presetName: string
  sourceSystem: string
  inputCurrency: 'EUR' | 'USD'
  fxRate: number
  confidentiality: ConfidentialityTier
  records: NormalizedRecord[]
  audit: AuditEvent[]
  stats: NormalizationStats
  cleanedCsv: string
  cleanedJson: string
  createdAt: string
  delimiter: string
  checksum?: string
  published?: boolean
}

export type PresetKey = 'dach' | 'us' | 'custom'

export type LocaleHint = 'de' | 'en' | 'auto'
export type CurrencyHint = 'EUR' | 'USD' | 'auto'

export interface ExportPreset {
  key: PresetKey
  name: string
  subtitle: string
  sourceSystem: string
  localeHint: LocaleHint
  currencyHint: CurrencyHint
  formatLabel: string
  badges: string[]
  text: string
}

export type ArtifactType =
  | 'Normalized dataset'
  | 'Executive deck'
  | 'Workbook'
  | 'Board memo'

export interface ArtifactVersion {
  version: string
  date: string
  checksum: string
  note: string
}

export interface ArtifactMetrics {
  records?: number
  revenueUSD?: number
  costUSD?: number
  fxRate?: number
}

export interface DataRoomArtifact {
  id: string
  name: string
  type: ArtifactType
  confidentiality: ConfidentialityTier
  workstream: string
  workstreamCode: string
  owner: string
  version: string
  updatedAt: string
  sourceSystem: string
  description: string
  content: string
  fileName: string
  checksum: string
  versions: ArtifactVersion[]
  rowCount?: number
  metrics?: ArtifactMetrics
  seriesKey?: string
  generated?: boolean
}

export type ToastTone = 'success' | 'info' | 'warning'

export interface ToastMessage {
  id: number
  title: string
  detail?: string
  tone: ToastTone
}

export type Notify = (title: string, detail?: string, tone?: ToastTone) => void
