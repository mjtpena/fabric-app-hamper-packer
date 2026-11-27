import { useCallback, useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  EmptyState,
  InlineError,
  PageHeader,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { checkWeight, costHamper, formatMoney, packs } from '../domain/rules';
import { addOrIncrementLine, loadHamperWorkspace, updateLineQty } from '../domain/store';
import type { Schema } from '../model';

export function PackingBenchPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadHamperWorkspace(store), [store]);
  const state = useAsync(load, [load]);

  const [selectedId, setSelectedId] = useState('');
  const [addItemId, setAddItemId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ws = state.data;
  const hampers = ws?.hampers ?? [];
  const activeHamper = hampers.find((h) => h.id === selectedId) ?? hampers[0] ?? null;
  const activeLines = useMemo(
    () => (ws && activeHamper ? ws.lines.filter((l) => l.hamperId === activeHamper.id) : []),
    [ws, activeHamper],
  );
  const activeGroups = useMemo(
    () => (ws && activeHamper ? ws.groups.filter((g) => g.hamperId === activeHamper.id) : []),
    [ws, activeHamper],
  );

  const pack = useMemo(
    () => (ws && activeHamper ? packs(activeHamper, activeLines, ws.itemsById) : null),
    [ws, activeHamper, activeLines],
  );
  const cost = useMemo(
    () => (ws && activeHamper ? costHamper(activeHamper, activeLines, ws.itemsById, activeGroups, ws.items) : null),
    [ws, activeHamper, activeLines, activeGroups],
  );
  const weight = useMemo(
    () => (ws && activeHamper ? checkWeight(activeHamper, activeLines, ws.itemsById) : null),
    [ws, activeHamper, activeLines],
  );

  const handleAdd = async () => {
    if (!ws || !activeHamper) return;
    const targetItem = addItemId || ws.items[0]?.id;
    if (!targetItem) return;
    setError(null);
    setBusy(true);
    try {
      await addOrIncrementLine(store, me, activeHamper, targetItem, activeLines);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add item.');
    } finally {
      setBusy(false);
    }
  };

  const handleQty = async (lineId: string, nextQty: number) => {
    if (!activeHamper) return;
    const line = activeLines.find((l) => l.id === lineId);
    if (!line) return;
    setError(null);
    setBusy(true);
    try {
      await updateLineQty(store, me, activeHamper, line, nextQty);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update line.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="Packing bench"
        subtitle="Add or remove items and watch the wicker basket repack live"
      />

      <InlineError error={error} />

      <DataState
        state={state}
        isEmpty={(d) => d.hampers.length === 0}
        empty={<EmptyState title="No hampers">Nothing to pack yet.</EmptyState>}
      >
        {(data) =>
          activeHamper && pack && cost && weight ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-[240px]">
                  <Select
                    aria-label="Select hamper"
                    value={activeHamper.id}
                    onChange={(e) => setSelectedId(e.target.value)}
                  >
                    {data.hampers.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.hamperName} ({h.qty} units)
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="min-w-[260px]">
                  <Select
                    aria-label="Catalogue item to add"
                    value={addItemId || data.items[0]?.id || ''}
                    onChange={(e) => setAddItemId(e.target.value)}
                  >
                    {data.items.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.itemName} ({it.category}, {formatMoney(it.costEx)})
                      </option>
                    ))}
                  </Select>
                </div>
                <Button variant="primary" disabled={busy} onClick={handleAdd}>
                  Add to basket
                </Button>
              </div>

              <StatStrip>
                <Stat label="Per-hamper cost" value={formatMoney(cost.perHamperCost)} hint={`Budget ${formatMoney(activeHamper.budget)}`} />
                <Stat label="Packed" value={String(pack.placements.length)} hint={`${pack.usedAreaPct}% floor`} />
                <Stat label="Overflow" value={String(pack.overflow.length)} hint="On counter" />
                <Stat label="Weight" value={`${weight.totalWeightG} g`} hint={weight.tier} />
              </StatStrip>

              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Item</Th>
                      <Th>Dimensions (mm)</Th>
                      <Th numeric>Qty</Th>
                      <Th numeric>Line cost</Th>
                      <Th>Fit</Th>
                      <Th>Action</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {cost.lines.map((d) => {
                      const isOv = pack.overflow.some((o) => o.lineId === d.lineId);
                      return (
                        <Tr key={d.lineId}>
                          <Td className="font-medium">{d.item.itemName}</Td>
                          <Td className="font-mono text-xs text-muted">
                            {d.item.wMm}×{d.item.dMm}×{d.item.hMm}
                          </Td>
                          <Td numeric>{d.lineQty}</Td>
                          <Td numeric>{formatMoney(d.lineCost)}</Td>
                          <Td>
                            <Badge tone={isOv ? 'warn' : 'ok'}>
                              {isOv ? 'Overflow' : 'Packed'}
                            </Badge>
                          </Td>
                          <Td>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => handleQty(d.lineId, d.lineQty - 1)}
                            >
                              Remove
                            </Button>
                          </Td>
                        </Tr>
                      );
                    })}
                  </tbody>
                </Table>
              </TableWrap>
            </div>
          ) : null
        }
      </DataState>
    </div>
  );
}
