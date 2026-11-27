import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { Item, ItemCategory, Schema } from './model';

const DAY_MS = 86_400_000;

interface ItemSeed {
  key: string;
  supplier: string;
  itemName: string;
  category: ItemCategory;
  costEx: number;
  wMm: number;
  dMm: number;
  hMm: number;
  weightG: number;
  alcohol: boolean;
  halal: boolean;
  allergens: string;
  leadDays: number;
  moq: number;
  breakQty: number | null;
  breakCost: number | null;
}

const CATALOGUE: ItemSeed[] = [
  // Supplier 1: Hearth & Orchard (10 items)
  { key: 'shiraz', supplier: 'Hearth & Orchard', itemName: 'Barossa Valley Shiraz 750ml', category: 'drink', costEx: 16.0, wMm: 82, dMm: 82, hMm: 165, weightG: 720, alcohol: true, halal: false, allergens: 'Sulphites', leadDays: 6, moq: 50, breakQty: 100, breakCost: 13.5 },
  { key: 'jasmine', supplier: 'Hearth & Orchard', itemName: 'Sparkling Jasmine Tea 750ml', category: 'drink', costEx: 11.5, wMm: 80, dMm: 80, hMm: 162, weightG: 680, alcohol: false, halal: true, allergens: 'None', leadDays: 5, moq: 50, breakQty: 100, breakCost: 9.8 },
  { key: 'coldbrew', supplier: 'Hearth & Orchard', itemName: 'Single-Origin Cold Brew Concentrate', category: 'drink', costEx: 12.0, wMm: 78, dMm: 78, hMm: 155, weightG: 540, alcohol: false, halal: true, allergens: 'None', leadDays: 7, moq: 40, breakQty: 100, breakCost: 10.2 },
  { key: 'prosecco', supplier: 'Hearth & Orchard', itemName: 'King Valley Prosecco Brut', category: 'drink', costEx: 17.5, wMm: 84, dMm: 84, hMm: 168, weightG: 740, alcohol: true, halal: false, allergens: 'Sulphites', leadDays: 6, moq: 50, breakQty: 100, breakCost: 15.0 },
  { key: 'panettone', supplier: 'Hearth & Orchard', itemName: 'Artisan Citrus Panettone Tin', category: 'sweet', costEx: 14.5, wMm: 125, dMm: 125, hMm: 150, weightG: 500, alcohol: false, halal: true, allergens: 'Gluten, Dairy, Egg', leadDays: 15, moq: 50, breakQty: 100, breakCost: 12.2 },
  { key: 'truffles', supplier: 'Hearth & Orchard', itemName: 'Dark Sea-Salt Chocolate Truffles', category: 'sweet', costEx: 9.8, wMm: 110, dMm: 95, hMm: 65, weightG: 220, alcohol: false, halal: true, allergens: 'Dairy, Soy', leadDays: 5, moq: 50, breakQty: 100, breakCost: 8.4 },
  { key: 'shortbread', supplier: 'Hearth & Orchard', itemName: 'Spiced Butter Shortbread Box', category: 'sweet', costEx: 7.2, wMm: 120, dMm: 85, hMm: 55, weightG: 240, alcohol: false, halal: true, allergens: 'Gluten, Dairy', leadDays: 4, moq: 50, breakQty: 100, breakCost: 6.1 },
  { key: 'halalbiscuit', supplier: 'Hearth & Orchard', itemName: 'Cardamom & Pistachio Halal Biscuits', category: 'sweet', costEx: 6.8, wMm: 115, dMm: 80, hMm: 55, weightG: 210, alcohol: false, halal: true, allergens: 'Gluten, Tree nuts', leadDays: 5, moq: 50, breakQty: 100, breakCost: 5.6 },
  { key: 'fudge', supplier: 'Hearth & Orchard', itemName: 'Salted Maple Fudge Pouch', category: 'sweet', costEx: 6.5, wMm: 95, dMm: 70, hMm: 45, weightG: 180, alcohol: false, halal: true, allergens: 'Dairy', leadDays: 4, moq: 50, breakQty: 100, breakCost: 5.4 },
  { key: 'nougat', supplier: 'Hearth & Orchard', itemName: 'Honey Almond Nougat Bar', category: 'sweet', costEx: 7.4, wMm: 105, dMm: 60, hMm: 40, weightG: 160, alcohol: false, halal: true, allergens: 'Tree nuts, Egg', leadDays: 5, moq: 50, breakQty: 100, breakCost: 6.2 },

  // Supplier 2: Meadow & Mill (9 items)
  { key: 'crackers', supplier: 'Meadow & Mill', itemName: 'Rosemary & Olive Oil Lavosh', category: 'savoury', costEx: 6.4, wMm: 125, dMm: 85, hMm: 60, weightG: 180, alcohol: false, halal: true, allergens: 'Gluten, Sesame', leadDays: 4, moq: 50, breakQty: 100, breakCost: 5.2 },
  { key: 'olives', supplier: 'Meadow & Mill', itemName: 'Marinated Kalamata Olives Jar', category: 'savoury', costEx: 7.8, wMm: 76, dMm: 76, hMm: 110, weightG: 340, alcohol: false, halal: true, allergens: 'None', leadDays: 5, moq: 50, breakQty: 100, breakCost: 6.5 },
  { key: 'chutney', supplier: 'Meadow & Mill', itemName: 'Spiced Fig & Walnut Chutney', category: 'savoury', costEx: 7.2, wMm: 74, dMm: 74, hMm: 105, weightG: 310, alcohol: false, halal: true, allergens: 'Tree nuts', leadDays: 5, moq: 50, breakQty: 100, breakCost: 6.0 },
  { key: 'almonds', supplier: 'Meadow & Mill', itemName: 'Smoked Tamari Roasted Almonds', category: 'savoury', costEx: 6.9, wMm: 90, dMm: 80, hMm: 75, weightG: 200, alcohol: false, halal: true, allergens: 'Tree nuts, Soy', leadDays: 4, moq: 50, breakQty: 100, breakCost: 5.7 },
  { key: 'porkrillettes', supplier: 'Meadow & Mill', itemName: 'Country Herb Terrine Jar', category: 'savoury', costEx: 9.2, wMm: 78, dMm: 78, hMm: 95, weightG: 260, alcohol: false, halal: false, allergens: 'None', leadDays: 7, moq: 40, breakQty: 100, breakCost: 7.8 },
  { key: 'oliveoil', supplier: 'Meadow & Mill', itemName: 'First-Press Estate Olive Oil 250ml', category: 'local', costEx: 11.2, wMm: 72, dMm: 72, hMm: 160, weightG: 460, alcohol: false, halal: true, allergens: 'None', leadDays: 6, moq: 50, breakQty: 100, breakCost: 9.5 },
  { key: 'honey', supplier: 'Meadow & Mill', itemName: 'Wildflower Raw Bush Honey', category: 'local', costEx: 9.4, wMm: 76, dMm: 76, hMm: 100, weightG: 360, alcohol: false, halal: true, allergens: 'None', leadDays: 5, moq: 50, breakQty: 100, breakCost: 7.9 },
  { key: 'balsamic', supplier: 'Meadow & Mill', itemName: 'Aged Modena Balsamic Glaze', category: 'local', costEx: 10.5, wMm: 70, dMm: 70, hMm: 145, weightG: 390, alcohol: false, halal: true, allergens: 'Sulphites', leadDays: 8, moq: 50, breakQty: 100, breakCost: 8.8 },
  { key: 'seasalt', supplier: 'Meadow & Mill', itemName: 'Flaked Tasmanian Sea Salt Tin', category: 'local', costEx: 6.2, wMm: 80, dMm: 80, hMm: 50, weightG: 150, alcohol: false, halal: true, allergens: 'None', leadDays: 4, moq: 50, breakQty: 100, breakCost: 5.1 },

  // Supplier 3: Studio Cedar (9 items)
  { key: 'candle', supplier: 'Studio Cedar', itemName: 'Cedar & Bergamot Soy Candle', category: 'non-food', costEx: 13.5, wMm: 88, dMm: 88, hMm: 105, weightG: 340, alcohol: false, halal: true, allergens: 'None', leadDays: 8, moq: 50, breakQty: 100, breakCost: 11.2 },
  { key: 'linen', supplier: 'Studio Cedar', itemName: 'Woven Flax Tea Towel Set', category: 'non-food', costEx: 10.8, wMm: 130, dMm: 95, hMm: 45, weightG: 190, alcohol: false, halal: true, allergens: 'None', leadDays: 7, moq: 40, breakQty: 100, breakCost: 9.0 },
  { key: 'coaster', supplier: 'Studio Cedar', itemName: 'Walnut Coaster Quartet', category: 'non-food', costEx: 9.5, wMm: 100, dMm: 100, hMm: 35, weightG: 210, alcohol: false, halal: true, allergens: 'None', leadDays: 9, moq: 50, breakQty: 100, breakCost: 7.8 },
  { key: 'mug', supplier: 'Studio Cedar', itemName: 'Speckled Stoneware Mug', category: 'non-food', costEx: 12.0, wMm: 95, dMm: 95, hMm: 100, weightG: 320, alcohol: false, halal: true, allergens: 'None', leadDays: 10, moq: 50, breakQty: 100, breakCost: 9.9 },
  { key: 'cardgold', supplier: 'Studio Cedar', itemName: 'Foil-Stamped Greeting Card', category: 'card', costEx: 2.2, wMm: 110, dMm: 15, hMm: 140, weightG: 25, alcohol: false, halal: true, allergens: 'None', leadDays: 3, moq: 50, breakQty: 100, breakCost: 1.7 },
  { key: 'cardlinen', supplier: 'Studio Cedar', itemName: 'Letterpress Linen Note Card', category: 'card', costEx: 2.6, wMm: 110, dMm: 15, hMm: 140, weightG: 28, alcohol: false, halal: true, allergens: 'None', leadDays: 3, moq: 50, breakQty: 100, breakCost: 2.0 },
  { key: 'tea', supplier: 'Studio Cedar', itemName: 'Loose-Leaf Earl Grey Caddy', category: 'treat', costEx: 8.6, wMm: 86, dMm: 86, hMm: 115, weightG: 190, alcohol: false, halal: true, allergens: 'None', leadDays: 6, moq: 50, breakQty: 100, breakCost: 7.2 },
  { key: 'cocoa', supplier: 'Studio Cedar', itemName: 'Belgian Drinking Chocolate Tin', category: 'treat', costEx: 8.2, wMm: 84, dMm: 84, hMm: 112, weightG: 260, alcohol: false, halal: true, allergens: 'Dairy', leadDays: 5, moq: 50, breakQty: 100, breakCost: 6.8 },
  { key: 'jam', supplier: 'Studio Cedar', itemName: 'Bitter Seville Marmalade Jar', category: 'treat', costEx: 6.8, wMm: 74, dMm: 74, hMm: 96, weightG: 290, alcohol: false, halal: true, allergens: 'None', leadDays: 5, moq: 50, breakQty: 100, breakCost: 5.5 },
];

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const hampers = store.repo('Hamper');
  const items = store.repo('Item');
  const lines = store.repo('Line');
  const groups = store.repo('Group');

  const now = ctx.now.getTime();
  const iso = (offsetDays: number) => new Date(now + offsetDays * DAY_MS).toISOString();

  const itemMap = new Map<string, Item>();
  for (const spec of CATALOGUE) {
    const { key, ...rest } = spec;
    const created = await items.create({ ...rest, createdBySub: 'elena-lead' });
    itemMap.set(key, created);
  }

  // 1. Standard Client Hamper (120 units) — over-packs the basket (2 items on counter) and is $3.10 over budget!
  // Budget: $65.00. Break costs at 120 units:
  // shiraz (13.50) + panettone (12.20, 15d lead!) + truffles (8.40) + crackers (5.20) + olives (6.50) + honey (7.90) + jam (5.50) = 59.20
  // + BASKET_COST (6.50) + WRAP_COST (2.40) = $68.10 -> $3.10 over $65.00 budget!
  const standard = await hampers.create({
    hamperName: 'Standard Client Hamper',
    tier: 'standard',
    basketWMm: 260,
    basketDMm: 210,
    basketHMm: 175,
    weightCapG: 2400,
    budget: 65.0,
    qty: 120,
    deliverBy: iso(16),
    ownerSub: 'elena-lead',
    ownerName: 'Elena Vance',
  });

  for (const key of ['shiraz', 'panettone', 'truffles', 'crackers', 'olives', 'honey', 'jam']) {
    await lines.create({
      hamperId: standard.id,
      ownerSub: standard.ownerSub,
      itemId: itemMap.get(key)!.id,
      qty: 1,
    });
  }

  // 4 Groups across hampers (including Singapore no-alcohol and KL halal-only on Standard)
  await groups.create({
    hamperId: standard.id,
    ownerSub: standard.ownerSub,
    label: 'Sydney & Melbourne',
    headcount: 55,
    noAlcohol: false,
    halalOnly: false,
    country: 'AU',
  });
  await groups.create({
    hamperId: standard.id,
    ownerSub: standard.ownerSub,
    label: 'Singapore Clients',
    headcount: 35,
    noAlcohol: true,
    halalOnly: false,
    country: 'SG',
  });
  await groups.create({
    hamperId: standard.id,
    ownerSub: standard.ownerSub,
    label: 'Kuala Lumpur Partners',
    headcount: 30,
    noAlcohol: true,
    halalOnly: true,
    country: 'MY',
  });

  // 2. Premium Partner Hamper (40 units — triggers MOQ shortfalls on 50-MOQ items!)
  const premium = await hampers.create({
    hamperName: 'Premium Partner Hamper',
    tier: 'premium',
    basketWMm: 320,
    basketDMm: 240,
    basketHMm: 185,
    weightCapG: 3000,
    budget: 88.0,
    qty: 40,
    deliverBy: iso(20),
    ownerSub: 'elena-lead',
    ownerName: 'Elena Vance',
  });

  for (const key of ['prosecco', 'truffles', 'crackers', 'oliveoil', 'candle', 'cardgold']) {
    await lines.create({
      hamperId: premium.id,
      ownerSub: premium.ownerSub,
      itemId: itemMap.get(key)!.id,
      qty: 1,
    });
  }

  await groups.create({
    hamperId: premium.id,
    ownerSub: premium.ownerSub,
    label: 'Board & Advisors',
    headcount: 40,
    noAlcohol: false,
    halalOnly: false,
    country: 'AU',
  });

  // 3. Executive Bespoke Hamper (12 units)
  const executive = await hampers.create({
    hamperName: 'Executive Bespoke Hamper',
    tier: 'executive',
    basketWMm: 360,
    basketDMm: 260,
    basketHMm: 195,
    weightCapG: 3600,
    budget: 115.0,
    qty: 12,
    deliverBy: iso(24),
    ownerSub: 'elena-lead',
    ownerName: 'Elena Vance',
  });

  for (const key of ['jasmine', 'halalbiscuit', 'chutney', 'balsamic', 'linen', 'tea', 'cardlinen']) {
    await lines.create({
      hamperId: executive.id,
      ownerSub: executive.ownerSub,
      itemId: itemMap.get(key)!.id,
      qty: 1,
    });
  }
}
