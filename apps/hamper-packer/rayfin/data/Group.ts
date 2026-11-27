import { boolean, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
})
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['hamperId', 'ownerSub'],
})
@role('authenticated', 'delete', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
})
export class Group {
  @uuid()
  id!: string;

  @uuid()
  hamperId!: string;

  @text({ max: 64 })
  ownerSub!: string;

  @text({ min: 2, max: 60 })
  label!: string;

  @int()
  headcount!: number;

  @boolean()
  noAlcohol!: boolean;

  @boolean()
  halalOnly!: boolean;

  @text({ max: 2 })
  country!: string;
}
