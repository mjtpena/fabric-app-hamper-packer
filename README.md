# Hamper Packer

Build corporate client hampers from a supplier catalogue under a per-hamper budget and the wicker basket's real millimetre dimensions, with volume price breaks, MOQ checks, recipient-group restrictions, and business-day order cut-offs.

![Screenshot](apps/hamper-packer/docs/screenshot.png)


## This repository

```text
apps/hamper-packer/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & rules

Corporate gifting breaks down when spreadsheets ignore physical footprints, supplier price breaks at 100 units clash with 50-unit MOQs, regional recipient groups require alcohol-free or halal-certified items, and long supplier lead times miss delivery dates.

Hamper Packer enforces five deterministic rules (`src/domain/config.ts`, `src/domain/rules.ts`):

1. **Deterministic shelf packing:** Shelf first-fit decreasing by footprint (`wMm × dMm`) on basket floor `W × D` with height cap `H`. Items taller than `H` or overflowing the floor are placed on the counter with exact millimetre overhang.
2. **Volume costing & MOQ:** Unit cost drops to `breakCost` when `qty × lineQty ≥ breakQty`; lines below `moq` are blocked. Per-hamper cost = `Σ unit × lineQty + BASKET_COST ($6.50) + WRAP_COST ($2.40)`. Over-budget hampers surface the biggest-saving compliant substitute.
3. **Composition & restrictions:** Requires at least one `sweet`, `savoury`, and `drink`, and at most one `alcohol`. `noAlcohol` and `halalOnly` groups flag non-compliant items and propose compliant same-category substitutes.
4. **Weight & freight tier:** `Σ weightG + BASKET_G (420g) ≤ weightCapG` stays on `SATCHEL` ($9.50); heavier hampers switch to `BOX` ($16.00, +$6.50 freight).
5. **Business-day lead times:** `orderBy = deliverBy − (max leadDays in business days) − PACK_DAYS (3)`. Items past today's date are flagged late.

## What it looks like

A top-down woven wicker basket drawn to its real aspect ratio over a packing bench: jars and bottles render as circles, boxes and tins as rounded rectangles with height shadows over paper shred. Overflow items sit on the counter in amber outlines; restricted items are hatched.

- **Lenses (`1`–`5`):** Category, Cost, Weight, Lead time, Restriction.
- **View-As (`V`):** Account lead vs Procurement.
- **Tools:** **Packing bench**, **Catalogue**, **Costing slip** (printable), **Swap shelf**, **Order cut-off**.
- **Fallbacks:** Accessible List view (`ViewToggle`) matching the Costing slip's exact cost and weight, reduced-motion support, and pure SVG rendering (`?nowebgl`).

## Prerequisites

- Microsoft Fabric Apps workload enabled in a workspace on a capacity with Edit permission.
- Node.js 20+ for local development and deployment.

## Run locally

```bash
# From the repo root
npm install

# Demo mode on port 5286
cd apps/hamper-packer
npm run dev

# Connected to Microsoft Fabric
npm run dev:fabric
```

## Deploy

```bash
cd apps/hamper-packer
npx rayfin up --workspace-id <workspace-id>
```

## Seed

```bash
cd apps/hamper-packer
npm run seed:fabric -- --admin-email you@org.com
```

The first persona (`Elena Vance`) is the default Account lead / admin.

## How it works

| Entity | Key fields | Row security (`@role`) |
| --- | --- | --- |
| `Hamper` | `hamperName`, `tier`, `basketWMm`, `basketDMm`, `basketHMm`, `weightCapG`, `budget`, `qty`, `deliverBy`, `ownerSub`, `ownerName` | Read: all authenticated. Create/Update/Delete: `claims.sub.eq(item.ownerSub)`. |
| `Item` | `supplier`, `itemName`, `category`, `costEx`, `wMm`, `dMm`, `hMm`, `weightG`, `alcohol`, `halal`, `allergens`, `leadDays`, `moq`, `breakQty?`, `breakCost?`, `createdBySub` | Read/Create: all authenticated. Update/Delete: `claims.sub.eq(item.createdBySub)`. |
| `Line` | `hamperId`, `ownerSub`, `itemId`, `qty` | Read: all authenticated. Create/Update/Delete: `claims.sub.eq(item.ownerSub)`. |
| `Group` | `hamperId`, `ownerSub`, `label`, `headcount`, `noAlcohol`, `halalOnly`, `country` | Read: all authenticated. Create/Update/Delete: `claims.sub.eq(item.ownerSub)`. |

## Known limits

- Packing uses 2D shelf first-fit decreasing (no vertical stacking of short items).
- Business-day lead time calculation skips weekends; public holidays are not deducted.

## Later

- CSV export of supplier purchase orders grouped by supplier and MOQ.
- Multi-layer tray packing for two-tier executive hampers.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 6.4 – Hamper Packer

**Blurb:** Stop guessing whether nine gourmet items will actually fit inside 120 client hampers. Hamper Packer draws a top-down woven wicker basket at true millimetre scale on Microsoft Fabric Apps, placing overflow items on the counter with exact overhang, applying 100-unit supplier price breaks and MOQ checks, flagging alcohol or halal restrictions with one-click substitutes, and computing business-day order cut-offs. Built by Datachain Consulting for AI at Work.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
