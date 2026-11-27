import { describe, expect, it } from 'vitest';

import type { Group, Item } from '../model';
import {
  checkComposition,
  checkWeight,
  computeLeadTimes,
  costHamper,
  packs,
  subtractBusinessDays,
} from './rules';

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function makeItem(overrides: Partial<Item> & { id: string; itemName: string }): Item {
  return {
    supplier: 'Test Supplier',
    category: 'sweet',
    costEx: 8,
    wMm: 90,
    dMm: 80,
    hMm: 100,
    weightG: 200,
    alcohol: false,
    halal: true,
    allergens: 'None',
    leadDays: 5,
    moq: 50,
    breakQty: 100,
    breakCost: 6.5,
    createdBySub: 'admin',
    ...overrides,
  };
}

describe('AC1: packs() determinism, non-overlap, and bounds (property test)', () => {
  it('returns identical placements for identical input and never overlaps or exceeds basket', () => {
    const rng = mulberry32(20260604);
    for (let trial = 0; trial < 40; trial++) {
      const hamper = { basketWMm: 320, basketDMm: 240, basketHMm: 180 };
      const count = 4 + Math.floor(rng() * 8);
      const items: Item[] = Array.from({ length: count }, (_, i) =>
        makeItem({
          id: `item-${trial}-${i}`,
          itemName: `Item ${i}`,
          wMm: 50 + Math.floor(rng() * 110),
          dMm: 50 + Math.floor(rng() * 100),
          hMm: 60 + Math.floor(rng() * 150),
        }),
      );
      const itemsById = new Map(items.map((it) => [it.id, it]));
      const lines = items.map((it, i) => ({ id: `l-${i}`, itemId: it.id, qty: 1 }));

      const r1 = packs(hamper, lines, itemsById);
      const r2 = packs(hamper, lines, itemsById);
      expect(r1).toEqual(r2);

      // Bounds & non-overlap
      for (let i = 0; i < r1.placements.length; i++) {
        const a = r1.placements[i];
        expect(a.xMm).toBeGreaterThanOrEqual(0);
        expect(a.yMm).toBeGreaterThanOrEqual(0);
        expect(a.xMm + a.wMm).toBeLessThanOrEqual(hamper.basketWMm);
        expect(a.yMm + a.dMm).toBeLessThanOrEqual(hamper.basketDMm);
        expect(a.hMm).toBeLessThanOrEqual(hamper.basketHMm);

        for (let j = i + 1; j < r1.placements.length; j++) {
          const b = r1.placements[j];
          const overlapX = a.xMm < b.xMm + b.wMm && a.xMm + a.wMm > b.xMm;
          const overlapY = a.yMm < b.yMm + b.dMm && a.yMm + a.dMm > b.yMm;
          expect(overlapX && overlapY).toBe(false);
        }
      }
    }
  });
});

describe('AC2: price break at breakQty and MOQ blocking', () => {
  it('applies breakCost at exact breakQty and blocks when under MOQ', () => {
    const item = makeItem({ id: 'i1', itemName: 'Truffle Tin', costEx: 10, breakQty: 100, breakCost: 8, moq: 50 });
    const itemsById = new Map([[item.id, item]]);

    const underMoq = costHamper({ qty: 40, budget: 50 }, [{ id: 'l1', itemId: 'i1', qty: 1 }], itemsById, [], [item]);
    expect(underMoq.lines[0].moqBlocked).toBe(true);
    expect(underMoq.lines[0].priceBreakApplied).toBe(false);
    expect(underMoq.lines[0].unitCost).toBe(10);

    const atBreak = costHamper({ qty: 100, budget: 50 }, [{ id: 'l1', itemId: 'i1', qty: 1 }], itemsById, [], [item]);
    expect(atBreak.lines[0].moqBlocked).toBe(false);
    expect(atBreak.lines[0].priceBreakApplied).toBe(true);
    expect(atBreak.lines[0].unitCost).toBe(8);
  });
});

describe('AC3: no-alcohol group flags wine and proposes compliant substitute', () => {
  it('flags wine and proposes sparkling tea in the same drink category', () => {
    const wine = makeItem({ id: 'wine', itemName: 'Barossa Shiraz', category: 'drink', alcohol: true, halal: false, costEx: 18 });
    const tea = makeItem({ id: 'tea', itemName: 'Sparkling Jasmine Tea', category: 'drink', alcohol: false, halal: true, costEx: 12 });
    const itemsById = new Map([
      [wine.id, wine],
      [tea.id, tea],
    ]);
    const group: Group = {
      id: 'g1',
      hamperId: 'h1',
      ownerSub: 'admin',
      label: 'Singapore Clients',
      headcount: 35,
      noAlcohol: true,
      halalOnly: false,
      country: 'SG',
    };
    const report = checkComposition([{ itemId: 'wine', qty: 1 }], itemsById, [group], [wine, tea]);
    expect(report.restrictionIssues).toHaveLength(1);
    expect(report.restrictionIssues[0].reason).toBe('noAlcohol');
    expect(report.restrictionIssues[0].substitute?.id).toBe('tea');
  });
});

describe('AC4: order-by counts business days and flags late items', () => {
  it('skips weekends when subtracting business days and flags late items', () => {
    // 2026-12-14 is Monday; subtracting 1 business day = 2026-12-11 (Friday)
    expect(subtractBusinessDays('2026-12-14T00:00:00.000Z', 1)).toBe('2026-12-11');

    const slowItem = makeItem({ id: 'slow', itemName: 'Artisan Panettone', leadDays: 15 });
    const itemsById = new Map([[slowItem.id, slowItem]]);
    const report = computeLeadTimes(
      { deliverBy: '2026-12-18T00:00:00.000Z' },
      [{ itemId: 'slow', qty: 1 }],
      itemsById,
      '2026-12-01T00:00:00.000Z',
    );
    expect(report.isLate).toBe(true);
    expect(report.lateItems).toHaveLength(1);
  });
});

describe('Rule 4: checkWeight courier tier', () => {
  it('switches from SATCHEL to BOX with freight diff when exceeding weightCapG', () => {
    const heavy = makeItem({ id: 'h', itemName: 'Heavy Jar', weightG: 2000 });
    const itemsById = new Map([[heavy.id, heavy]]);
    const report = checkWeight({ weightCapG: 2000 }, [{ itemId: 'h', qty: 1 }], itemsById);
    expect(report.tier).toBe('BOX');
    expect(report.freightDiff).toBe(6.5);
  });
});
