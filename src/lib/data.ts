import type { DataRoomArtifact, ExportPreset } from './types'

const dachExport = `Report RAG_BI_4410 // Wert Group DACH — Revenue & Direct Cost Ledger
Client: Projekt Meridian; Extract: 2026-11-30; Currency: EUR; Source: SAP S/4HANA FI-CA

Kostenstelle;Land;Region;Leistungsbereich;Buchungsdatum;Umsatz_EUR;Aufwand_EUR;Status
1001 – Advisory;DE;DACH;Post-Merger Integration;03.11.2026;1.284.500,50 €;812.300,00 €;Active
1002 – Financial Services;AT;DACH;Portfolio Governance;04.11.2026;874.200,00 €;561.400,25 €;Active
1003 – Industrie;CH;deutschland;Operating Model;06.11.2026;642.750,80 €;488.215,40 €;Active
1001 – Advisory;DE;DACH;Post-Merger Integration;03.11.2026;1.284.500,50 €;812.300,00 €;Active
1004 – Gesundheit;DE;DE;Post-Merger Integration;09.11.2026;1.015.900,00 €;699.850,00 €;Active
1005 – Technologie;DE;DACH;Portfolio Governance;10.11.2026;728.400,00 €;402.900,00 €;Active
1002 – Financial Services;AT;AT;Portfolio Governance;12.11.2026;893.600,00 €;574.100,00 €;Review
1001 – Advisory;DE;DACH;post-merger integration;03.11.2026;1.284.500,50 €;812.300,00 €;Active
1006 – Energie;CH;Schweiz;Operating Model;13.11.2026;559.300,00 €;390.450,00 €;Active
1003 – Industrie;DE;DACH;Post-Merger Integration;16.11.2026;1.442.000,00 €;920.780,00 €;Active
1004 – Gesundheit;DE;DACH;Portfolio Governance;17.11.2026;932.750,00 €;605.200,00 €;Active
1005 – Technologie;DE;DACH;Operating Model;31.02.2026;691.200,00 €;420.100,00 €;Active
1005 – Technologie;DE;DACH;Operating Model;18.11.2026;691.200,00 €;420.100,00 €;Active
1002 – Financial Services;DE;DACH;Portfolio Governance;19.11.2026;1.108.450,00 €;702.330,00 €;Active
1007 – Konsum;DE;DACH;Operating Model;20.11.2026;486.900,00 €;355.120,00 €;Active
1006 – Energie;CH;DACH;Post-Merger Integration;23.11.2026;318.400,00 €;401.700,00 €;Review
1003 – Industrie;DE;DACH;Portfolio Governance;24.11.2026;1.260.300,00 €;830.450,00 €;Active
1002 – Financial Services;AT;DACH;Portfolio Governance;04.11.2026;874.200,00 €;561.400,25 €;Active
1004 – Gesundheit;AT;Österreich;Operating Model;26.11.2026;707.800,00 €;468.950,00 €;Active
1001 – Advisory;DE;DACH;Post-Merger Integration;27.11.2026;1.331.200,00 €;844.610,00 €;Active
1007 – Konsum;DE;DACH;Portfolio Governance;30.11.2026;596.400,00 €;386.900,00 €;Active

;;;;;;
Hinweis: Beträge inkl. anteiliger Reisekosten; keine Umsatzsteuer.
Quelle: SAP S/4HANA — FI-CA Ledger / RAG_BI_4410
Vertraulich — Nur für den internen Gebrauch.
Gesamt (Kontrolle):;;;;11.842.330,50 €;9.401.200,00 €;
;Summenzeile nicht für Auswertung verwenden;;;;`

const usExport = `QuickBooks Export // Wert Group US Holdings
Report period: FY2026; Generated: 11/30/2026; Currency: USD; Entity: Meridian US, Inc.

Business Unit,Region,Workstream,Close Date,Revenue,Cost,Status
US Commercial,"north america - east",US HQ Operating Model,11/03/2026,"$1,450,200.00","$912,400.00",Active
Corporate Services,"NA_East",Portfolio Governance,11/04/2026,"$868,750.00","$534,200.00",Active
Public Sector,"North America - West",US HQ Operating Model,11/06/2026,"$1,215,900.50","$798,310.25",Active
US Commercial,"na west",Portfolio Governance,11/09/2026,"$644,800.00","$402,600.00",Active
Technology,"North America - Central",US HQ Operating Model,11/11/2026,"$1,078,450.00","$690,880.00",Active
Corporate Services,"NA_East",Portfolio Governance,11/04/2026,"$868,750.00","$534,200.00",Active
Public Sector,US West,Portfolio Governance,11/13/2026,"$712,600.00","$438,450.00",Active
US Commercial,"north america - east",US HQ Operating Model,11/03/2026,"$1,450,200.00","$912,400.00",Active
Consumer,NA Midwest,Portfolio Governance,11/17/2026,"$593,300.00","$367,900.00",Review

Technology,NA_East,US HQ Operating Model,11/18/2026,"$1,322,700.00","$845,150.00",Active
Public Sector,NA West,Portfolio Governance,11/20/2026,"$806,450.00","$502,300.00",Active
US Commercial,NA Central,US HQ Operating Model,11/23/2026,"$985,600.00","$624,800.00",Active
Corporate Services,NA_East,Portfolio Governance,11/25/2026,"$758,200.00","$459,900.00",Active
Consumer,US East,US HQ Operating Model,11/27/2026,"$1,107,850.00","$699,300.00",Active
Public Sector,,Portfolio Governance,11/28/2026,"$0.00","$42,500.00",Review
Technology,US West,Portfolio Governance,11/29/2026,"$934,100.00","$581,200.00",Active
US Commercial,NA East,US HQ Operating Model,11/30/2026,"$1,410,300.00","$887,900.00",Active
Corporate Services,"north america - east",portfolio governance,11/04/2026,"$868,750.00","$534,200.00",Active

,,,,,,
Source: QuickBooks Online — Consolidated P&L extract
Note: All amounts in USD. "Review" rows pending controller sign-off.
Prepared by: Corporate FP&A, Boston
Confidential — internal distribution only`

const customExport = `Business Unit\tRegion\tWorkstream\tPeriod\tRevenue\tCost\tStatus
Advisory\tDACH\tPost-Merger Integration\t2026-11-12\t1284500.50\t812300.00\tActive
Financial Services\tNorth America - East\tUS HQ Operating Model\t2026-11-14\t984300.00\t604200.00\tActive
Technology\tNorth America - West\tPortfolio Governance\t2026-11-16\t642750.00\t388900.00\tActive
Advisory\tDACH\tPost-Merger Integration\t2026-11-12\t1284500.50\t812300.00\tActive
Healthcare\tDACH\tPost-Merger Integration\t2026-11-19\t721400.00\t478250.00\tReview
Energy\tDACH\tOperating Model\t2026-11-22\t486900.00\t312750.00\tActive
# Replace this text with an export. Comma and tab delimiters are both supported.`

export const EXPORT_PRESETS: ExportPreset[] = [
  {
    key: 'dach',
    name: 'DACH Regional Subsidiary',
    subtitle: 'SAP S/4HANA · FI-CA ledger extract',
    sourceSystem: 'SAP S/4HANA — FI',
    localeHint: 'de',
    currencyHint: 'EUR',
    formatLabel: 'Semicolon-delimited',
    badges: ['Semicolon', 'EUR amounts', 'DD.MM.YYYY', 'Footnotes'],
    text: dachExport,
  },
  {
    key: 'us',
    name: 'US HQ ERP Export',
    subtitle: 'QuickBooks Online · Consolidated P&L',
    sourceSystem: 'QuickBooks Online',
    localeHint: 'en',
    currencyHint: 'USD',
    formatLabel: 'Comma-delimited',
    badges: ['Comma', 'USD strings', 'MM/DD/YYYY', 'Spacer rows'],
    text: usExport,
  },
  {
    key: 'custom',
    name: 'Paste a Custom Export',
    subtitle: 'CSV or TSV · schema auto-detection',
    sourceSystem: 'Client export',
    localeHint: 'auto',
    currencyHint: 'auto',
    formatLabel: 'Delimited text',
    badges: ['Auto delimiter', 'Flexible schema', 'Live editor'],
    text: customExport,
  },
]

const seedNorthAmericaCsv = `record_id,business_unit,region,workstream,period,revenue_usd,cost_usd,margin_usd,margin_pct,status,source_system
US-0412,US Commercial,North America — East,US HQ Operating Model,2026-11-30,1410300.00,887900.00,522400.00,37.04,Active,QuickBooks Online
US-0411,Technology,North America — East,US HQ Operating Model,2026-11-18,1322700.00,845150.00,477550.00,36.10,Active,QuickBooks Online
US-0410,Consumer,North America — East,US HQ Operating Model,2026-11-27,1107850.00,699300.00,408550.00,36.88,Active,QuickBooks Online
US-0409,Public Sector,North America — West,US HQ Operating Model,2026-11-06,1215900.50,798310.25,417590.25,34.34,Active,QuickBooks Online`

const seedDachCsv = `record_id,business_unit,region,workstream,period,revenue_usd,cost_usd,margin_usd,margin_pct,status,source_system
DACH-0284,Advisory,DACH,Post-Merger Integration,2026-11-27,1437696.00,912178.80,525517.20,36.55,Active,SAP S/4HANA — FI
DACH-0283,Industrials,DACH,Post-Merger Integration,2026-11-16,1557360.00,994442.40,562917.60,36.15,Active,SAP S/4HANA — FI
DACH-0282,Financial Services,DACH,Portfolio Governance,2026-11-19,1197126.00,758516.40,438609.60,36.64,Active,SAP S/4HANA — FI
DACH-0281,Healthcare & Life Sciences,DACH,Post-Merger Integration,2026-11-09,1097172.00,755838.00,341334.00,31.11,Active,SAP S/4HANA — FI`

const synergyBoardBrief = `# DACH Synergy Realization — Board Review

**Engagement:** Project Meridian · DACH Post-Merger Integration  
**Prepared for:** Board Transaction Committee  
**Version:** 4.0 · 28 November 2026

## Executive position

The integration has delivered EUR 18.4m of run-rate synergies against a EUR 22.0m year-one commitment, with 84% of the identified value now under active workstream ownership. Procurement and footprint rationalization remain ahead of plan; commercial cross-sell is the principal source of downside risk.

## Decisions requested

1. Approve the accelerated consolidation of the Zürich and Munich finance hubs.
2. Release the second tranche of integration spend for the commercial workstream.
3. Confirm the board reporting cadence for the remaining integration period.

## Delivery confidence

| Workstream | Run-rate impact | Confidence | Next gate |
| --- | --- | --- | --- |
| Procurement | EUR 6.8m | High | 12 Dec 2026 |
| Footprint | EUR 4.2m | High | 19 Dec 2026 |
| Commercial | EUR 3.9m | Medium | 09 Jan 2027 |
| Technology | EUR 3.5m | Medium | 16 Jan 2027 |

## Governance note

This artifact is restricted to the Board Transaction Committee and named engagement principals. Distribution outside the designated control group requires written approval from the engagement partner.`

const valueCreationBrief = `# US HQ Operating Model — Value Creation Plan

**Engagement:** Project Meridian · US HQ Operating Model  
**Prepared for:** Board Transaction Committee  
**Version:** 3.1 · 30 November 2026

## Thesis

The US platform can support a 240 basis point improvement in contribution margin by rebalancing delivery capacity toward retained accounts, consolidating three overlapping support functions, and repricing the public-sector portfolio.

## Value bridge

- Network and vendor consolidation: USD 5.8m annualized.
- Delivery pyramid reset: USD 3.4m annualized.
- Support function consolidation: USD 2.6m annualized.
- Public-sector pricing remediation: USD 1.1m annualized.

## Near-term milestones

1. Confirm retained-account list and account coverage model by 11 December 2026.
2. Complete support function consultation planning by 18 December 2026.
3. Rebaseline the FY2027 operating budget at the January leadership offsite.

## Board control

Distribution is limited to the Board Transaction Committee, the Chief Executive Officer, and designated Wert Group engagement leadership.`

const cadenceMemo = `# Portfolio Governance — Operating Cadence

**Engagement:** Project Meridian · Portfolio Governance  
**Prepared by:** Wert Group PMO  
**Version:** 1.6 · 21 November 2026

## Operating rhythm

- Monday: portfolio risk and liquidity stand-up, 30 minutes.
- Wednesday: value office review with workstream leads, 60 minutes.
- Friday: executive decision log and dependency review, 45 minutes.
- Monthly: board-ready value realization pack, issued five business days before the board meeting.

## Decision rights

Workstream leads own delivery decisions within approved budgets. Cross-workstream dependencies, headcount actions, and changes above USD 250,000 require endorsement from the Portfolio Steering Committee.

## Data discipline

All workstream reporting is reconciled against the normalized finance ledger before pack issuance. Material adjustments are logged in the decision register with an accountable owner and a dated resolution.`

const workplanCsv = `workstream_id,workstream,milestone,owner,start_date,end_date,status,confidence
PMI-01,Finance hub consolidation,J. Vogel,2026-10-06,2026-12-12,On track,High
PMI-02,Procurement workstream,E. Whitfield,2026-10-13,2026-12-19,On track,High
PMI-03,Commercial cross-sell,M. Feld,2026-10-20,2027-01-09,At risk,Medium
PMI-04,Technology separation,P. Raman,2026-11-03,2027-01-16,On track,Medium
PMI-05,People and works council,C. Duarte,2026-10-27,2026-12-23,At risk,Medium`

export const SEED_ARTIFACTS: DataRoomArtifact[] = [
  {
    id: 'artifact-na-baseline',
    name: 'North America Cost Baseline — FY2026',
    type: 'Normalized dataset',
    confidentiality: 'Workstream Shared',
    workstream: 'US HQ Operating Model',
    workstreamCode: 'US-HQ',
    owner: 'M. Feld',
    version: '2.3',
    updatedAt: '2026-11-24T16:20:00Z',
    sourceSystem: 'QuickBooks Online',
    description:
      'Controller-approved cost baseline for the US operating model. Regional labels, close dates, and currency strings reconciled to the engagement master data standard.',
    content: seedNorthAmericaCsv,
    fileName: 'wert-na-cost-baseline-fy2026.csv',
    checksum: '',
    rowCount: 412,
    metrics: { records: 412, revenueUSD: 14825400, costUSD: 9204800, fxRate: 1 },
    versions: [
      { version: '2.3', date: '2026-11-24T16:20:00Z', checksum: '', note: 'November close incorporated; three duplicate postings removed.' },
      { version: '2.2', date: '2026-11-17T09:05:00Z', checksum: '', note: 'Region labels normalized to the North America territory hierarchy.' },
      { version: '2.0', date: '2026-11-03T14:40:00Z', checksum: '', note: 'Initial controller-approved baseline.' },
    ],
  },
  {
    id: 'artifact-dach-ledger',
    name: 'DACH Revenue & Cost Ledger — FY2026',
    type: 'Normalized dataset',
    confidentiality: 'Board Restricted',
    workstream: 'DACH Post-Merger Integration',
    workstreamCode: 'DACH-PMI',
    owner: 'J. Vogel',
    version: '6.4',
    updatedAt: '2026-11-27T11:45:00Z',
    sourceSystem: 'SAP S/4HANA — FI',
    description:
      'Reconciled German subsidiary ledger with EUR-to-USD translation at the engagement planning rate. Includes exception log for the November close.',
    content: seedDachCsv,
    fileName: 'wert-dach-ledger-fy2026.csv',
    checksum: '',
    rowCount: 286,
    metrics: { records: 286, revenueUSD: 16890432, costUSD: 10864188, fxRate: 1.08 },
    versions: [
      { version: '6.4', date: '2026-11-27T11:45:00Z', checksum: '', note: 'November ledger refresh and FX alignment.' },
      { version: '6.2', date: '2026-11-18T15:10:00Z', checksum: '', note: 'Cost centre hierarchy updated following finance hub decision.' },
      { version: '6.0', date: '2026-11-05T08:30:00Z', checksum: '', note: 'Board reporting cut established.' },
    ],
  },
  {
    id: 'artifact-synergy-deck',
    name: 'DACH Synergy Realization — Board Review',
    type: 'Executive deck',
    confidentiality: 'Board Restricted',
    workstream: 'DACH Post-Merger Integration',
    workstreamCode: 'DACH-PMI',
    owner: 'E. Whitfield',
    version: '4.0',
    updatedAt: '2026-11-28T18:10:00Z',
    sourceSystem: 'Wert Group value office',
    description:
      'Board review deck covering run-rate synergy realization, confidence by workstream, and the next decision gates for the DACH integration.',
    content: synergyBoardBrief,
    fileName: 'dach-synergy-realization-board-review-v4.md',
    checksum: '',
    versions: [
      { version: '4.0', date: '2026-11-28T18:10:00Z', checksum: '', note: 'Board-ready version approved by engagement partner.' },
      { version: '3.2', date: '2026-11-20T12:00:00Z', checksum: '', note: 'Commercial workstream downside sensitivity added.' },
      { version: '3.0', date: '2026-11-12T17:25:00Z', checksum: '', note: 'Steering committee version issued.' },
    ],
  },
  {
    id: 'artifact-value-deck',
    name: 'US HQ Value Creation Plan — Board Review',
    type: 'Executive deck',
    confidentiality: 'Board Restricted',
    workstream: 'US HQ Operating Model',
    workstreamCode: 'US-HQ',
    owner: 'E. Whitfield',
    version: '3.1',
    updatedAt: '2026-11-30T20:05:00Z',
    sourceSystem: 'Wert Group value office',
    description:
      'Value creation thesis, annualized value bridge, and near-term operating milestones for the US HQ transformation.',
    content: valueCreationBrief,
    fileName: 'us-hq-value-creation-board-review-v3.md',
    checksum: '',
    versions: [
      { version: '3.1', date: '2026-11-30T20:05:00Z', checksum: '', note: 'Public-sector pricing scenario refreshed.' },
      { version: '3.0', date: '2026-11-22T16:30:00Z', checksum: '', note: 'Board review draft approved for controlled circulation.' },
    ],
  },
  {
    id: 'artifact-cadence-memo',
    name: 'Portfolio Governance — Operating Cadence',
    type: 'Board memo',
    confidentiality: 'Workstream Shared',
    workstream: 'Portfolio Governance',
    workstreamCode: 'PF-GOV',
    owner: 'P. Raman',
    version: '1.6',
    updatedAt: '2026-11-21T10:15:00Z',
    sourceSystem: 'Wert Group PMO',
    description:
      'Operating rhythm, decision rights, escalation thresholds, and data discipline for the Project Meridian portfolio.',
    content: cadenceMemo,
    fileName: 'portfolio-governance-operating-cadence-v1.md',
    checksum: '',
    versions: [
      { version: '1.6', date: '2026-11-21T10:15:00Z', checksum: '', note: 'Decision thresholds aligned with steering committee charter.' },
      { version: '1.4', date: '2026-11-07T09:45:00Z', checksum: '', note: 'Reconciliation control added to reporting cadence.' },
    ],
  },
  {
    id: 'artifact-pmi-workplan',
    name: 'DACH Integration Workplan',
    type: 'Workbook',
    confidentiality: 'Workstream Shared',
    workstream: 'DACH Post-Merger Integration',
    workstreamCode: 'DACH-PMI',
    owner: 'J. Vogel',
    version: '5.2',
    updatedAt: '2026-11-26T13:50:00Z',
    sourceSystem: 'Anaplan',
    description:
      'Workstream-level milestones, owners, confidence ratings, and integration dates maintained by the DACH PMO.',
    content: workplanCsv,
    fileName: 'dach-integration-workplan-v5.csv',
    checksum: '',
    rowCount: 5,
    versions: [
      { version: '5.2', date: '2026-11-26T13:50:00Z', checksum: '', note: 'Commercial workstream rephased to January gate.' },
      { version: '5.0', date: '2026-11-14T11:20:00Z', checksum: '', note: 'Workplan rebaselined after steering committee.' },
    ],
  },
]

export const ENGAGEMENT = {
  name: 'Project Meridian',
  code: 'PRJ-MER-2026',
  phase: 'Execution · Value Realization',
  principal: 'A. Voss',
  principalRole: 'Engagement Manager',
}
