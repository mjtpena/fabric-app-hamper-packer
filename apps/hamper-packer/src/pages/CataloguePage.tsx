import { useCallback, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Dialog,
  EmptyState,
  Field,
  InlineError,
  Input,
  PageHeader,
  SearchInput,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { formatMoney } from '../domain/rules';
import { createCatalogueItem, loadHamperWorkspace } from '../domain/store';
import type { ItemCategory, Schema } from '../model';

export function CataloguePage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadHamperWorkspace(store), [store]);
  const state = useAsync(load, [load]);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [itemName, setItemName] = useState('');
  const [supplier, setSupplier] = useState('Hearth & Orchard');
  const [category, setCategory] = useState<ItemCategory>('sweet');
  const [costEx, setCostEx] = useState('8.50');
  const [wMm, setWMm] = useState('95');
  const [dMm, setDMm] = useState('80');
  const [hMm, setHMm] = useState('70');
  const [weightG, setWeightG] = useState('220');
  const [leadDays, setLeadDays] = useState('5');
  const [moq, setMoq] = useState('50');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createCatalogueItem(store, me, {
        supplier,
        itemName,
        category,
        costEx: Number(costEx),
        wMm: Number(wMm),
        dMm: Number(dMm),
        hMm: Number(hMm),
        weightG: Number(weightG),
        alcohol: false,
        halal: true,
        allergens: 'None',
        leadDays: Number(leadDays),
        moq: Number(moq),
        breakQty: 100,
        breakCost: Math.round(Number(costEx) * 0.85 * 100) / 100,
      });
      setOpen(false);
      setItemName('');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add item.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="Catalogue"
        subtitle="Supplier items, dimensions, MOQs, and 100-unit price breaks"
        actions={
          <Button variant="primary" onClick={() => setOpen(true)}>
            Add supplier item
          </Button>
        }
      />

      <InlineError error={error} />

      <DataState
        state={state}
        isEmpty={(d) => d.items.length === 0}
        empty={<EmptyState title="Empty catalogue">Add supplier items to start building hampers.</EmptyState>}
      >
        {(data) => {
          const filtered = data.items.filter(
            (i) =>
              i.itemName.toLowerCase().includes(query.toLowerCase()) ||
              i.supplier.toLowerCase().includes(query.toLowerCase()) ||
              i.category.toLowerCase().includes(query.toLowerCase()),
          );
          const suppliers = new Set(data.items.map((i) => i.supplier)).size;
          return (
            <div className="space-y-5">
              <StatStrip>
                <Stat label="Catalogue items" value={String(data.items.length)} hint={`${suppliers} suppliers`} />
                <Stat label="Halal certified" value={String(data.items.filter((i) => i.halal).length)} hint="Ready for Halal groups" />
                <Stat label="Alcoholic" value={String(data.items.filter((i) => i.alcohol).length)} hint="Flagged for SG / MY" />
                <Stat label="Max lead time" value={`${Math.max(...data.items.map((i) => i.leadDays))}d`} hint="Business days" />
              </StatStrip>

              <div className="max-w-sm">
                <SearchInput value={query} onChange={setQuery} placeholder="Filter by item, supplier, category…" />
              </div>

              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Item</Th>
                      <Th>Supplier</Th>
                      <Th>Category</Th>
                      <Th numeric>Base</Th>
                      <Th numeric>Break</Th>
                      <Th numeric>MOQ</Th>
                      <Th numeric>Lead</Th>
                      <Th>Flags</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {filtered.map((it) => (
                      <Tr key={it.id}>
                        <Td className="font-medium">{it.itemName}</Td>
                        <Td className="text-muted">{it.supplier}</Td>
                        <Td>{it.category}</Td>
                        <Td numeric>{formatMoney(it.costEx)}</Td>
                        <Td numeric>
                          {it.breakCost != null && it.breakQty != null
                            ? `${formatMoney(it.breakCost)} @ ${it.breakQty}`
                            : '—'}
                        </Td>
                        <Td numeric>{it.moq}</Td>
                        <Td numeric>{it.leadDays}d</Td>
                        <Td>
                          <div className="flex flex-wrap gap-1">
                            {it.alcohol && <Badge tone="warn">Alcohol</Badge>}
                            {it.halal && <Badge tone="ok">Halal</Badge>}
                          </div>
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </div>
          );
        }}
      </DataState>

      <Dialog open={open} onClose={() => setOpen(false)} title="Add supplier item">
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Item name" htmlFor="cat-name">
            <Input id="cat-name" value={itemName} onChange={(e) => setItemName(e.target.value)} required />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Supplier" htmlFor="cat-sup">
              <Input id="cat-sup" value={supplier} onChange={(e) => setSupplier(e.target.value)} required />
            </Field>
            <Field label="Category" htmlFor="cat-cat">
              <Select id="cat-cat" value={category} onChange={(e) => setCategory(e.target.value as ItemCategory)}>
                <option value="sweet">Sweet</option>
                <option value="savoury">Savoury</option>
                <option value="drink">Drink</option>
                <option value="local">Local</option>
                <option value="treat">Treat</option>
                <option value="card">Card</option>
                <option value="non-food">Non-food</option>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Cost ($)" htmlFor="cat-cost">
              <Input id="cat-cost" type="number" step="0.10" value={costEx} onChange={(e) => setCostEx(e.target.value)} required />
            </Field>
            <Field label="Weight (g)" htmlFor="cat-wt">
              <Input id="cat-wt" type="number" value={weightG} onChange={(e) => setWeightG(e.target.value)} required />
            </Field>
            <Field label="Lead (days)" htmlFor="cat-lead">
              <Input id="cat-lead" type="number" value={leadDays} onChange={(e) => setLeadDays(e.target.value)} required />
            </Field>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <Field label="W (mm)" htmlFor="cat-w">
              <Input id="cat-w" type="number" value={wMm} onChange={(e) => setWMm(e.target.value)} required />
            </Field>
            <Field label="D (mm)" htmlFor="cat-d">
              <Input id="cat-d" type="number" value={dMm} onChange={(e) => setDMm(e.target.value)} required />
            </Field>
            <Field label="H (mm)" htmlFor="cat-h">
              <Input id="cat-h" type="number" value={hMm} onChange={(e) => setHMm(e.target.value)} required />
            </Field>
            <Field label="MOQ" htmlFor="cat-moq">
              <Input id="cat-moq" type="number" value={moq} onChange={(e) => setMoq(e.target.value)} required />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save item
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
