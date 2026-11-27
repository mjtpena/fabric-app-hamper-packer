import type { Group, Hamper, Item, Line } from '../model';
import { HAMPER_CONFIG } from './config';

export function roundCents(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatMoney(n: number): string {
  return `$${n.toFixed(2)}`;
}

export interface Placement {
  lineId: string;
  itemId: string;
  instanceIndex: number;
  xMm: number;
  yMm: number;
  wMm: number;
  dMm: number;
  hMm: number;
  item: Item;
}

export interface OverflowItem {
  lineId: string;
  itemId: string;
  instanceIndex: number;
  reason: 'height' | 'footprint';
  overflowMm: number;
  item: Item;
}

export interface PackResult {
  placements: Placement[];
  overflow: OverflowItem[];
  usedAreaPct: number;
}

/**
 * Rule 1: Pure, deterministic shelf first-fit decreasing by footprint on basket floor W x D with height cap H.
 * Items taller than H are rejected; output is placements and overflow list.
 */
export function packs(
  hamper: Pick<Hamper, 'basketWMm' | 'basketDMm' | 'basketHMm'>,
  lines: ReadonlyArray<Pick<Line, 'id' | 'itemId' | 'qty'>>,
  itemsById: ReadonlyMap<string, Item>,
): PackResult {
  const expanded: { lineId: string; itemId: string; instanceIndex: number; item: Item }[] = [];
  for (const line of lines) {
    const item = itemsById.get(line.itemId);
    if (!item || line.qty <= 0) continue;
    for (let i = 0; i < line.qty; i++) {
      expanded.push({ lineId: line.id, itemId: item.id, instanceIndex: i, item });
    }
  }

  // Deterministic sort: footprint descending, then dMm desc, then itemName asc, then lineId + index
  expanded.sort((a, b) => {
    const areaDiff = b.item.wMm * b.item.dMm - a.item.wMm * a.item.dMm;
    if (areaDiff !== 0) return areaDiff;
    const dDiff = b.item.dMm - a.item.dMm;
    if (dDiff !== 0) return dDiff;
    const nameDiff = a.item.itemName.localeCompare(b.item.itemName);
    if (nameDiff !== 0) return nameDiff;
    const idDiff = a.lineId.localeCompare(b.lineId);
    if (idDiff !== 0) return idDiff;
    return a.instanceIndex - b.instanceIndex;
  });

  const placements: Placement[] = [];
  const overflow: OverflowItem[] = [];
  const shelves: { y: number; height: number; usedW: number }[] = [];

  for (const entry of expanded) {
    const { item } = entry;
    if (item.hMm > hamper.basketHMm) {
      overflow.push({
        ...entry,
        reason: 'height',
        overflowMm: item.hMm - hamper.basketHMm,
      });
      continue;
    }

    if (item.wMm > hamper.basketWMm || item.dMm > hamper.basketDMm) {
      overflow.push({
        ...entry,
        reason: 'footprint',
        overflowMm: Math.max(item.wMm - hamper.basketWMm, item.dMm - hamper.basketDMm),
      });
      continue;
    }

    let placed = false;
    for (const shelf of shelves) {
      if (shelf.usedW + item.wMm <= hamper.basketWMm && item.dMm <= shelf.height) {
        placements.push({
          lineId: entry.lineId,
          itemId: entry.itemId,
          instanceIndex: entry.instanceIndex,
          xMm: shelf.usedW,
          yMm: shelf.y,
          wMm: item.wMm,
          dMm: item.dMm,
          hMm: item.hMm,
          item,
        });
        shelf.usedW += item.wMm;
        placed = true;
        break;
      }
    }

    if (!placed) {
      const nextY = shelves.reduce((sum, s) => sum + s.height, 0);
      if (nextY + item.dMm <= hamper.basketDMm) {
        shelves.push({ y: nextY, height: item.dMm, usedW: item.wMm });
        placements.push({
          lineId: entry.lineId,
          itemId: entry.itemId,
          instanceIndex: entry.instanceIndex,
          xMm: 0,
          yMm: nextY,
          wMm: item.wMm,
          dMm: item.dMm,
          hMm: item.hMm,
          item,
        });
      } else {
        overflow.push({
          ...entry,
          reason: 'footprint',
          overflowMm: nextY + item.dMm - hamper.basketDMm,
        });
      }
    }
  }

  const basketArea = Math.max(1, hamper.basketWMm * hamper.basketDMm);
  const usedArea = placements.reduce((s, p) => s + p.wMm * p.dMm, 0);

  return {
    placements,
    overflow,
    usedAreaPct: Math.min(100, Math.round((usedArea / basketArea) * 100)),
  };
}

export interface LineCostDetail {
  lineId: string;
  item: Item;
  lineQty: number;
  totalUnits: number;
  unitCost: number;
  priceBreakApplied: boolean;
  moqBlocked: boolean;
  moqShortfall: number;
  lineCost: number;
}

export interface CostSummary {
  lines: LineCostDetail[];
  itemsSubtotal: number;
  basketCost: number;
  wrapCost: number;
  perHamperCost: number;
  overBudgetBy: number;
  moqBlockedCount: number;
  savingSubstitute: {
    replaceItem: Item;
    withItem: Item;
    savingPerHamper: number;
  } | null;
}

export function unitCostForVolume(item: Pick<Item, 'costEx' | 'breakQty' | 'breakCost'>, totalUnits: number): {
  unitCost: number;
  priceBreakApplied: boolean;
} {
  if (item.breakQty != null && item.breakCost != null && totalUnits >= item.breakQty) {
    return { unitCost: item.breakCost, priceBreakApplied: true };
  }
  return { unitCost: item.costEx, priceBreakApplied: false };
}

export function itemPassesGroups(item: Pick<Item, 'alcohol' | 'halal'>, groups: ReadonlyArray<Pick<Group, 'noAlcohol' | 'halalOnly'>>): boolean {
  for (const g of groups) {
    if (g.noAlcohol && item.alcohol) return false;
    if (g.halalOnly && !item.halal) return false;
  }
  return true;
}

/**
 * Rule 2: Costing with price breaks, MOQ blocking, basket+wrap overhead, and biggest saving substitute.
 */
export function costHamper(
  hamper: Pick<Hamper, 'qty' | 'budget'>,
  lines: ReadonlyArray<Pick<Line, 'id' | 'itemId' | 'qty'>>,
  itemsById: ReadonlyMap<string, Item>,
  groups: ReadonlyArray<Pick<Group, 'noAlcohol' | 'halalOnly'>>,
  allItems: ReadonlyArray<Item>,
): CostSummary {
  const details: LineCostDetail[] = [];

  for (const line of lines) {
    const item = itemsById.get(line.itemId);
    if (!item || line.qty <= 0) continue;
    const totalUnits = hamper.qty * line.qty;
    const { unitCost, priceBreakApplied } = unitCostForVolume(item, totalUnits);
    const moqBlocked = totalUnits < item.moq;
    details.push({
      lineId: line.id,
      item,
      lineQty: line.qty,
      totalUnits,
      unitCost,
      priceBreakApplied,
      moqBlocked,
      moqShortfall: moqBlocked ? item.moq - totalUnits : 0,
      lineCost: roundCents(unitCost * line.qty),
    });
  }

  const itemsSubtotal = roundCents(details.reduce((s, d) => s + d.lineCost, 0));
  const perHamperCost = roundCents(itemsSubtotal + HAMPER_CONFIG.BASKET_COST + HAMPER_CONFIG.WRAP_COST);
  const overBudgetBy = Math.max(0, roundCents(perHamperCost - hamper.budget));

  let savingSubstitute: CostSummary['savingSubstitute'] = null;
  if (overBudgetBy > 0) {
    for (const d of details) {
      const candidates = allItems
        .filter(
          (cand) =>
            cand.id !== d.item.id &&
            cand.category === d.item.category &&
            itemPassesGroups(cand, groups),
        )
        .map((cand) => ({
          cand,
          cost: unitCostForVolume(cand, d.totalUnits).unitCost,
        }))
        .sort((a, b) => a.cost - b.cost);

      const cheapest = candidates[0];
      if (cheapest && cheapest.cost < d.unitCost) {
        const saving = roundCents((d.unitCost - cheapest.cost) * d.lineQty);
        if (!savingSubstitute || saving > savingSubstitute.savingPerHamper) {
          savingSubstitute = {
            replaceItem: d.item,
            withItem: cheapest.cand,
            savingPerHamper: saving,
          };
        }
      }
    }
  }

  return {
    lines: details,
    itemsSubtotal,
    basketCost: HAMPER_CONFIG.BASKET_COST,
    wrapCost: HAMPER_CONFIG.WRAP_COST,
    perHamperCost,
    overBudgetBy,
    moqBlockedCount: details.filter((d) => d.moqBlocked).length,
    savingSubstitute,
  };
}

export interface RestrictionIssue {
  groupId: string;
  groupLabel: string;
  item: Item;
  reason: 'noAlcohol' | 'halalOnly';
  substitute: Item | null;
}

export interface CompositionReport {
  missingCategories: string[];
  alcoholCount: number;
  tooMuchAlcohol: boolean;
  restrictionIssues: RestrictionIssue[];
}

/**
 * Rule 3: Composition (sweet, savoury, drink, max 1 alcohol) and per-group restriction substitutes.
 */
export function checkComposition(
  lines: ReadonlyArray<Pick<Line, 'itemId' | 'qty'>>,
  itemsById: ReadonlyMap<string, Item>,
  groups: ReadonlyArray<Group>,
  allItems: ReadonlyArray<Item>,
): CompositionReport {
  const presentCategories = new Set<string>();
  let alcoholCount = 0;
  const lineItems: Item[] = [];

  for (const line of lines) {
    const item = itemsById.get(line.itemId);
    if (!item || line.qty <= 0) continue;
    presentCategories.add(item.category);
    if (item.alcohol) alcoholCount += line.qty;
    lineItems.push(item);
  }

  const missingCategories = HAMPER_CONFIG.REQUIRED_CATEGORIES.filter(
    (c) => !presentCategories.has(c),
  );

  const restrictionIssues: RestrictionIssue[] = [];
  for (const group of groups) {
    for (const item of lineItems) {
      if (group.noAlcohol && item.alcohol) {
        const sub =
          allItems
            .filter(
              (c) =>
                c.id !== item.id &&
                c.category === item.category &&
                !c.alcohol &&
                (!group.halalOnly || c.halal),
            )
            .sort((a, b) => a.costEx - b.costEx)[0] ?? null;
        restrictionIssues.push({
          groupId: group.id,
          groupLabel: group.label,
          item,
          reason: 'noAlcohol',
          substitute: sub,
        });
      }
      if (group.halalOnly && !item.halal) {
        const sub =
          allItems
            .filter(
              (c) =>
                c.id !== item.id &&
                c.category === item.category &&
                c.halal &&
                (!group.noAlcohol || !c.alcohol),
            )
            .sort((a, b) => a.costEx - b.costEx)[0] ?? null;
        restrictionIssues.push({
          groupId: group.id,
          groupLabel: group.label,
          item,
          reason: 'halalOnly',
          substitute: sub,
        });
      }
    }
  }

  return {
    missingCategories,
    alcoholCount,
    tooMuchAlcohol: alcoholCount > HAMPER_CONFIG.MAX_ALCOHOL_ITEMS,
    restrictionIssues,
  };
}

export interface WeightReport {
  itemsWeightG: number;
  basketWeightG: number;
  totalWeightG: number;
  weightCapG: number;
  tier: 'SATCHEL' | 'BOX';
  freightCost: number;
  freightDiff: number;
}

/**
 * Rule 4: Weight cap & courier tier.
 */
export function checkWeight(
  hamper: Pick<Hamper, 'weightCapG'>,
  lines: ReadonlyArray<Pick<Line, 'itemId' | 'qty'>>,
  itemsById: ReadonlyMap<string, Item>,
): WeightReport {
  let itemsWeightG = 0;
  for (const line of lines) {
    const item = itemsById.get(line.itemId);
    if (!item || line.qty <= 0) continue;
    itemsWeightG += item.weightG * line.qty;
  }
  const totalWeightG = itemsWeightG + HAMPER_CONFIG.BASKET_G;
  const tier: 'SATCHEL' | 'BOX' = totalWeightG <= hamper.weightCapG ? 'SATCHEL' : 'BOX';
  const freightCost = HAMPER_CONFIG.FREIGHT[tier];
  const freightDiff =
    tier === 'BOX' ? roundCents(HAMPER_CONFIG.FREIGHT.BOX - HAMPER_CONFIG.FREIGHT.SATCHEL) : 0;

  return {
    itemsWeightG,
    basketWeightG: HAMPER_CONFIG.BASKET_G,
    totalWeightG,
    weightCapG: hamper.weightCapG,
    tier,
    freightCost,
    freightDiff,
  };
}

/**
 * Subtract N business days (Mon–Fri) from an ISO date string, returning YYYY-MM-DD.
 */
export function subtractBusinessDays(isoDate: string, businessDays: number): string {
  const d = new Date(isoDate);
  const cur = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  let remaining = Math.max(0, Math.floor(businessDays));
  while (remaining > 0) {
    cur.setUTCDate(cur.getUTCDate() - 1);
    const day = cur.getUTCDay();
    if (day !== 0 && day !== 6) {
      remaining -= 1;
    }
  }
  return cur.toISOString().slice(0, 10);
}

export interface LeadTimeItem {
  item: Item;
  orderBy: string;
  isLate: boolean;
}

export interface LeadTimeReport {
  deliverBy: string;
  maxLeadDays: number;
  orderBy: string;
  isLate: boolean;
  items: LeadTimeItem[];
  lateItems: LeadTimeItem[];
}

/**
 * Rule 5: Lead time — order-by = deliverBy - (leadDays in business days) - PACK_DAYS (3).
 */
export function computeLeadTimes(
  hamper: Pick<Hamper, 'deliverBy'>,
  lines: ReadonlyArray<Pick<Line, 'itemId' | 'qty'>>,
  itemsById: ReadonlyMap<string, Item>,
  nowIso: string,
): LeadTimeReport {
  const todayStr = nowIso.slice(0, 10);
  const items: LeadTimeItem[] = [];
  let maxLeadDays = 0;

  for (const line of lines) {
    const item = itemsById.get(line.itemId);
    if (!item || line.qty <= 0) continue;
    if (item.leadDays > maxLeadDays) maxLeadDays = item.leadDays;
    const itemOrderBy = subtractBusinessDays(hamper.deliverBy, item.leadDays + HAMPER_CONFIG.PACK_DAYS);
    items.push({
      item,
      orderBy: itemOrderBy,
      isLate: itemOrderBy < todayStr,
    });
  }

  const orderBy = subtractBusinessDays(hamper.deliverBy, maxLeadDays + HAMPER_CONFIG.PACK_DAYS);
  const lateItems = items.filter((i) => i.isLate);

  return {
    deliverBy: hamper.deliverBy.slice(0, 10),
    maxLeadDays,
    orderBy,
    isLate: orderBy < todayStr,
    items,
    lateItems,
  };
}
