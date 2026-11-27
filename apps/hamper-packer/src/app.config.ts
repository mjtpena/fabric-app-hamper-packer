/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  {
    sub: 'elena-lead',
    name: 'Elena Vance',
    email: 'elena@example.com',
    isAdmin: true,
    role: 'Account lead',
  },
  {
    sub: 'marcus-proc',
    name: 'Marcus Reid',
    email: 'marcus@example.com',
    isAdmin: false,
    role: 'Procurement',
  },
  {
    sub: 'tara-viewer',
    name: 'Tara Singh',
    email: 'tara@example.com',
    isAdmin: false,
    role: 'Viewer',
  },
];

export const config: AppConfig<Schema> = {
  appId: 'hamper-packer',
  title: 'Hamper Packer',
  tagline: 'Client hamper costing, basket packing, and compliance',
  accent: 'olive',
  logoPaths: [
    'M4 10H20L18.5 19.5H5.5L4 10Z',
    'M7 10C7 6.5 9.2 4.5 12 4.5C14.8 4.5 17 6.5 17 10',
    'M8.5 13.5H15.5',
    'M9 16.5H15',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Basket', end: true },
    { to: '/bench', label: 'Packing bench' },
    { to: '/catalogue', label: 'Catalogue' },
    { to: '/slip', label: 'Costing slip' },
    { to: '/swaps', label: 'Swap shelf' },
    { to: '/cutoff', label: 'Order cut-off' },
    { to: '/about', label: 'About' },
  ],
};
