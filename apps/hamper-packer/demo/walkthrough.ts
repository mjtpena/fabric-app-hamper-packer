import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  appId: 'hamper-packer',
  title: 'Hamper Packer — Client Hamper Costing',
  scenes: [
    {
      name: 'The basket from above',
      path: '/',
      steps: [
        { say: 'Packing 120 client hampers sounds easy until nine items fit on a spreadsheet and only five fit in the wicker basket.' },
        { say: 'Hamper Packer draws every tin, jar, box, and bottle at its true millimetre footprint inside the basket.' },
        { say: 'Items that overflow sit on the counter in amber with exact millimetre overhang, while restricted items are hatched.' },
      ],
    },
    {
      name: 'Lenses and Today panel',
      path: '/',
      steps: [
        {
          say: 'Switch to the Restriction lens to see which items conflict with Singapore’s no-alcohol or Kuala Lumpur’s halal-only rules.',
          act: async (page) => {
            await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Restriction/i }).click();
          },
        },
        {
          say: 'Today surfaces budget overruns, counter overflow, late lead times, and restriction flags.',
          act: async (page) => {
            await page.getByRole('button', { name: /over budget/i }).click();
          },
        },
      ],
    },
    {
      name: 'Swap shelf compliance',
      path: '/swaps',
      steps: [
        { say: 'On the Swap shelf, Hamper Packer proposes the cheapest compliant substitute in the same category.' },
        {
          say: 'One click swaps Barossa Valley Shiraz for Sparkling Jasmine Tea, clearing the alcohol restriction and saving money.',
          act: async (page) => {
            await page.getByRole('button', { name: 'Swap in' }).first().click();
          },
        },
      ],
    },
    {
      name: 'Costing slip & Order cut-off',
      path: '/slip',
      steps: [
        { say: 'The Costing slip applies 100-unit supplier price breaks, checks MOQs, and calculates courier weight tiers.' },
        { say: 'Built on Microsoft Fabric Apps — real dimensions, real compliance, zero last-minute surprises.' },
      ],
    },
  ],
};
