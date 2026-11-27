import { Card, PageHeader, Section, Stat, StatStrip } from '@x10/shared/ui';

import { HAMPER_CONFIG } from '../domain/config';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="About Hamper Packer"
        subtitle="Client hamper costing, real basket dimensions, and compliance"
      />

      <StatStrip>
        <Stat label="Basket + wrap" value={`$${(HAMPER_CONFIG.BASKET_COST + HAMPER_CONFIG.WRAP_COST).toFixed(2)}`} hint={`$${HAMPER_CONFIG.BASKET_COST.toFixed(2)} + $${HAMPER_CONFIG.WRAP_COST.toFixed(2)}`} />
        <Stat label="Basket tare" value={`${HAMPER_CONFIG.BASKET_G} g`} hint="Added to item weight" />
        <Stat label="Pack buffer" value={`${HAMPER_CONFIG.PACK_DAYS} days`} hint="Business days" />
        <Stat label="Freight tiers" value={`$${HAMPER_CONFIG.FREIGHT.SATCHEL.toFixed(2)} / $${HAMPER_CONFIG.FREIGHT.BOX.toFixed(2)}`} hint="Satchel vs Box" />
      </StatStrip>

      <Section title="How it works">
        <Card>
          <ul className="list-disc space-y-2 pl-5 text-sm text-fg">
            <li>
              <strong>Deterministic shelf packing:</strong> Items are sorted by footprint descending and packed onto
              shelves inside the basket’s true millimetre dimensions; anything taller than the basket or overflowing
              the floor is placed on the counter with exact millimetre overflow.
            </li>
            <li>
              <strong>Volume pricing & MOQ:</strong> Price breaks apply automatically at <code>breakQty</code>, while
              orders below supplier <code>moq</code> are flagged.
            </li>
            <li>
              <strong>Dietary & regional compliance:</strong> No-alcohol and halal-only recipient groups automatically
              flag non-compliant items and propose the cheapest compliant substitute in the same category.
            </li>
            <li>
              <strong>Business-day lead times:</strong> Order-by dates count business days backwards from delivery,
              including {HAMPER_CONFIG.PACK_DAYS} packing days.
            </li>
          </ul>
        </Card>
      </Section>

      <Section title="Note">
        <Card>
          <p className="text-sm text-muted">
            Hamper Packer supports corporate gifting procurement and packing planning; verify final allergen and
            halal certificates directly with each supplier.
          </p>
        </Card>
      </Section>
    </div>
  );
}
