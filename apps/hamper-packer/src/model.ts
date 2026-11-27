import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type HamperTier = 'standard' | 'premium' | 'executive';
export type ItemCategory = 'sweet' | 'savoury' | 'drink' | 'local' | 'treat' | 'card' | 'non-food';

export const limits = {
  hamperName: { min: 3, max: 80 },
  supplier: { min: 2, max: 60 },
  itemName: { min: 3, max: 80 },
  allergens: { max: 100 },
  groupLabel: { min: 2, max: 60 },
} as const;

export interface Hamper {
  id: string;
  hamperName: string;
  tier: HamperTier;
  basketWMm: number;
  basketDMm: number;
  basketHMm: number;
  weightCapG: number;
  budget: number;
  qty: number;
  deliverBy: string;
  ownerSub: string;
  ownerName: string;
}

export interface Item {
  id: string;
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
  createdBySub: string;
}

export interface Line {
  id: string;
  hamperId: string;
  ownerSub: string;
  itemId: string;
  qty: number;
}

export interface Group {
  id: string;
  hamperId: string;
  ownerSub: string;
  label: string;
  headcount: number;
  noAlcohol: boolean;
  halalOnly: boolean;
  country: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Hamper: Hamper;
  Item: Item;
  Line: Line;
  Group: Group;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Hamper: {
    name: 'Hamper',
    fields: {
      id: 'uuid',
      hamperName: 'text',
      tier: 'text',
      basketWMm: 'int',
      basketDMm: 'int',
      basketHMm: 'int',
      weightCapG: 'int',
      budget: 'decimal',
      qty: 'int',
      deliverBy: 'date',
      ownerSub: 'text',
      ownerName: 'text',
    },
  },
  Item: {
    name: 'Item',
    fields: {
      id: 'uuid',
      supplier: 'text',
      itemName: 'text',
      category: 'text',
      costEx: 'decimal',
      wMm: 'int',
      dMm: 'int',
      hMm: 'int',
      weightG: 'int',
      alcohol: 'bool',
      halal: 'bool',
      allergens: 'text',
      leadDays: 'int',
      moq: 'int',
      breakQty: 'int',
      breakCost: 'decimal',
      createdBySub: 'text',
    },
  },
  Line: {
    name: 'Line',
    fields: {
      id: 'uuid',
      hamperId: 'uuid',
      ownerSub: 'text',
      itemId: 'uuid',
      qty: 'int',
    },
  },
  Group: {
    name: 'Group',
    fields: {
      id: 'uuid',
      hamperId: 'uuid',
      ownerSub: 'text',
      label: 'text',
      headcount: 'int',
      noAlcohol: 'bool',
      halalOnly: 'bool',
      country: 'text',
    },
  },
};
