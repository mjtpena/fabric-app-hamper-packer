import { date, decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type HamperTier = 'standard' | 'premium' | 'executive';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
})
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
})
export class Hamper {
  @uuid()
  id!: string;

  @text({ min: 3, max: 80 })
  hamperName!: string;

  @set('standard', 'premium', 'executive')
  tier!: HamperTier;

  @int()
  basketWMm!: number;

  @int()
  basketDMm!: number;

  @int()
  basketHMm!: number;

  @int()
  weightCapG!: number;

  @decimal()
  budget!: number;

  @int()
  qty!: number;

  @date()
  deliverBy!: Date;

  @text({ max: 64 })
  ownerSub!: string;

  @text({ max: 100 })
  ownerName!: string;
}
