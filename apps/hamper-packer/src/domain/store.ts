import { PermissionError, RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import {
  limits,
  type Group,
  type Hamper,
  type Item,
  type ItemCategory,
  type Line,
  type Schema,
} from '../model';

export interface HamperWorkspaceData {
  hampers: Hamper[];
  items: Item[];
  itemsById: Map<string, Item>;
  lines: Line[];
  groups: Group[];
}

export async function loadHamperWorkspace(store: DataStore<Schema>): Promise<HamperWorkspaceData> {
  const [hampers, items, lines, groups] = await Promise.all([
    store.repo('Hamper').list(),
    store.repo('Item').list(),
    store.repo('Line').list(),
    store.repo('Group').list(),
  ]);

  hampers.sort((a, b) => b.qty - a.qty);
  items.sort((a, b) => a.itemName.localeCompare(b.itemName));

  const itemsById = new Map<string, Item>(items.map((i) => [i.id, i]));
  return { hampers, items, itemsById, lines, groups };
}

export async function addOrIncrementLine(
  store: DataStore<Schema>,
  actor: Person,
  hamper: Hamper,
  itemId: string,
  existingLines: Line[],
): Promise<Line> {
  if (hamper.ownerSub !== actor.sub && !actor.isAdmin) {
    throw new PermissionError('Only the hamper owner can edit lines.');
  }
  const existing = existingLines.find((l) => l.hamperId === hamper.id && l.itemId === itemId);
  if (existing) {
    return store.repo('Line').update(existing.id, { qty: existing.qty + 1 });
  }
  return store.repo('Line').create({
    hamperId: hamper.id,
    ownerSub: hamper.ownerSub,
    itemId,
    qty: 1,
  });
}

export async function updateLineQty(
  store: DataStore<Schema>,
  actor: Person,
  hamper: Hamper,
  line: Line,
  qty: number,
): Promise<void> {
  if (hamper.ownerSub !== actor.sub && !actor.isAdmin) {
    throw new PermissionError('Only the hamper owner can edit lines.');
  }
  if (qty <= 0) {
    await store.repo('Line').remove(line.id);
  } else {
    await store.repo('Line').update(line.id, { qty });
  }
}

export async function swapLineItem(
  store: DataStore<Schema>,
  actor: Person,
  hamper: Hamper,
  line: Line,
  newItemId: string,
): Promise<Line> {
  if (hamper.ownerSub !== actor.sub && !actor.isAdmin) {
    throw new PermissionError('Only the hamper owner can swap items.');
  }
  return store.repo('Line').update(line.id, { itemId: newItemId });
}

export interface CreateItemInput {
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

export async function createCatalogueItem(
  store: DataStore<Schema>,
  actor: Person,
  input: CreateItemInput,
): Promise<Item> {
  const itemName = input.itemName.trim();
  const supplier = input.supplier.trim();
  if (itemName.length < limits.itemName.min || itemName.length > limits.itemName.max) {
    throw new RuleError(`Item name must be ${limits.itemName.min}–${limits.itemName.max} characters.`);
  }
  if (supplier.length < limits.supplier.min || supplier.length > limits.supplier.max) {
    throw new RuleError(`Supplier must be ${limits.supplier.min}–${limits.supplier.max} characters.`);
  }
  if (input.costEx <= 0 || input.wMm <= 0 || input.dMm <= 0 || input.hMm <= 0) {
    throw new RuleError('Cost and dimensions must be positive.');
  }

  return store.repo('Item').create({
    ...input,
    itemName,
    supplier,
    createdBySub: actor.sub,
  });
}
