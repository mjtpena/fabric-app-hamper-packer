import { boolean, decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type ItemCategory = 'sweet' | 'savoury' | 'drink' | 'local' | 'treat' | 'card' | 'non-food';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create')
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBySub),
  exclude: ['createdBySub'],
})
@role('authenticated', 'delete', {
  policy: (claims, item) => claims.sub.eq(item.createdBySub),
})
export class Item {
  @uuid()
  id!: string;

  @text({ min: 2, max: 60 })
  supplier!: string;

  @text({ min: 3, max: 80 })
  itemName!: string;

  @set('sweet', 'savoury', 'drink', 'local', 'treat', 'card', 'non-food')
  category!: ItemCategory;

  @decimal()
  costEx!: number;

  @int()
  wMm!: number;

  @int()
  dMm!: number;

  @int()
  hMm!: number;

  @int()
  weightG!: number;

  @boolean()
  alcohol!: boolean;

  @boolean()
  halal!: boolean;

  @text({ max: 100 })
  allergens!: string;

  @int()
  leadDays!: number;

  @int()
  moq!: number;

  @int({ optional: true })
  breakQty?: number;

  @decimal({ optional: true })
  breakCost?: number;

  @text({ max: 64 })
  createdBySub!: string;
}
