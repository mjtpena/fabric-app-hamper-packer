import { entity, int, role, text, uuid } from '@microsoft/rayfin-core';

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
export class Line {
  @uuid()
  id!: string;

  @uuid()
  hamperId!: string;

  @text({ max: 64 })
  ownerSub!: string;

  @uuid()
  itemId!: string;

  @int()
  qty!: number;
}
