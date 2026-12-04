# Wert Group — Cross-Border Data Normalization, Client Data Room & Staffing Suite

**Live Demo:** [https://wert-dataroom-poc.vercel.app](https://wert-dataroom-poc.vercel.app)

An executive engagement workspace for **Project Meridian**, combining client export reconciliation, consulting staffing economics, and a governed artifact repository in a single-page application.

Built with Vite, React, TypeScript, Tailwind CSS, and lucide-react.

---

## Workspace overview

### 1. Client Export Normalizer (ETL)

Reconciles messy regional finance exports into a single governed ledger.

- **Three source presets** with realistic export conditions:
  - **DACH Regional Subsidiary (SAP S/4HANA):** semicolon-delimited, German amount notation, `DD.MM.YYYY` dates, cost-centre labels, duplicate postings, spacer rows, footnotes, and a control total.
  - **US HQ ERP (QuickBooks Online):** comma-delimited, currency-formatted amounts, `MM/DD/YYYY` dates, inconsistent region labels, duplicate postings, and footer notes.
  - **Custom CSV / TSV:** live editor with delimiter and schema detection.
- **Normalization pipeline:** header mapping, non-tabular row removal, amount parsing, ISO date standardization, EUR-to-USD translation, master-data reconciliation, duplicate collapse, and anomaly validation.
- **Cleaning audit log:** ordered transformation trace with counts for merged postings, standardized dates, excluded rows, currency handling, regional mappings, and quarantined exceptions.
- **Executive ledger:** sortable and filterable table with sticky totals, anomaly markers, and margin-by-posting view.
- **Exports:** clean CSV and structured JSON, including transformation metadata.
- **Governed publication:** each run is sealed with a SHA-256 content digest and published as a versioned artifact in the Client Data Room.

### 2. Engagement Staffing Planner

A live model of delivery capacity and engagement economics across five practitioners and three active workstreams.

- Weekly capacity grid with allocation controls in **hours** or **percent of capacity**.
- Real-time utilization bars, a target marker, near-capacity indicators, and overallocation warnings.
- **Balance to capacity** action for scaling overallocated practitioners back within weekly capacity.
- Editable workstream bill and delivery-cost rates.
- Weekly and 13-week projection views.
- Firm-level KPIs: utilization, billed value, direct burn, and blended gross margin.

### 3. Client Data Room

A controlled repository for engagement deliverables and normalized datasets.

- Versioned artifacts: normalized datasets, executive decks, workbooks, and board memos.
- Confidentiality tiers: **Board Restricted** and **Workstream Shared**.
- Full-text search, type and tier filters, and sorting by recency, name, or version.
- Artifact detail drawer with:
  - SHA-256 content digest and copy action.
  - Live integrity verification against the registered digest.
  - Source and transformation lineage.
  - Dataset metrics and version history.
  - Governed download of the current version.
- Room-level manifest download with artifact index and current digests.
- Normalizer publications automatically appear in the repository and update the same artifact lineage as new versions.

---

## Normalization rules

The parser accepts CSV, TSV, and semicolon-delimited text. It detects the delimiter from header structure and field consistency, then resolves the header row from a library of common English and German finance labels.

| Canonical field | Examples of accepted labels |
| --- | --- |
| Business unit | `Business Unit`, `Division`, `Cost Center`, `Kostenstelle` |
| Region | `Region`, `Market`, `Territory`, `Gebiet` |
| Workstream | `Workstream`, `Service Line`, `Leistungsbereich` |
| Period | `Period`, `Date`, `Close Date`, `Buchungsdatum` |
| Revenue | `Revenue`, `Sales`, `Umsatz`, `Umsatz_EUR` |
| Cost | `Cost`, `Expense`, `Aufwand`, `Aufwand_EUR` |
| Status | `Status`, `Review Status`, `Posting Status` |
| Source system | `Source System`, `Quelle` |

### Data handling behavior

- Currency symbols and thousands separators are stripped before numeric conversion.
- European decimal commas and US decimal points are resolved from the raw notation.
- Ambiguous day/month ordering is resolved from the source convention and component ranges.
- Invalid calendar dates and unparseable amounts are quarantined with line-level audit entries.
- Control totals, spacer rows, metadata preambles, and footer notes are excluded from the ledger.
- Duplicate detection runs **after** canonicalization, so postings that differ only by regional label, date convention, or workstream casing are still identified.
- EUR-denominated sources are translated to USD using the user-defined planning rate (default `1.0800`).
- Missing regions are retained as `Unassigned` with an exception marker rather than silently dropped.

### Clean ledger schema

```text
record_id, business_unit, region, workstream, period,
revenue_usd, cost_usd, margin_usd, margin_pct, status,
source_system, flags
```

---

## Data Room integrity model

Each artifact carries a SHA-256 content digest calculated with the browser Web Crypto API. The detail drawer can recompute the digest and compare it with the registered value. Version history retains the digest associated with each published version.

Normalizer publications use a stable lineage key per source preset. Re-running normalization for the same preset increments the artifact version rather than creating a duplicate repository entry.

---

## Technology

- **Vite 6** for development and production builds
- **React 19** with TypeScript
- **Tailwind CSS 4** through the official Vite plugin
- **lucide-react** for interface iconography
- **Web Crypto API** for SHA-256 content integrity
- **Inter**, **Source Serif 4**, and **IBM Plex Mono** for the interface typography

## Local development

```bash
npm install
npm run dev
```

The Vite development server will print the local URL.

## Quality checks

```bash
npm run typecheck
npm run build
```

`npm run build` runs TypeScript validation and produces the production bundle in `dist/`.

To preview the production build locally:

```bash
npm run preview
```

## Deployment

The repository includes a `vercel.json` configured for a Vite single-page application:

```json
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Production deployment: **https://wert-dataroom-poc.vercel.app**

Deploy with the Vercel CLI:

```bash
npx vercel --prod
```

Or import the repository in the Vercel dashboard. No environment variables are required for the core workflows.

---

## Project structure

```text
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── Header.tsx
│   │   └── ui.tsx
│   ├── lib/
│   │   ├── checksum.ts
│   │   ├── cn.ts
│   │   ├── data.ts
│   │   ├── format.ts
│   │   ├── normalizer.ts
│   │   └── types.ts
│   ├── tabs/
│   │   ├── DataRoomTab.tsx
│   │   ├── NormalizerTab.tsx
│   │   └── StaffingTab.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

---

## Data and confidentiality

Client export text is processed in the current browser session. The workspace does not transmit source payloads to an external service for normalization or indexing. Seeded engagement artifacts are illustrative project records prepared for the Project Meridian workspace.

This application is intended for internal engagement demonstration and executive review. Distribution outside a designated control group requires engagement partner approval.

**Wert Group** · Boston · London · Zürich
