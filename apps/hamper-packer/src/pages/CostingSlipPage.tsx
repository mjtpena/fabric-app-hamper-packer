import { useCallback, useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  EmptyState,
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

import { checkWeight, costHamper, formatMoney, roundCents } from '../domain/rules';
import { loadHamperWorkspace } from '../domain/store';
import type { Schema } from '../model';

export function CostingSlipPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadHamperWorkspace(store), [store]);
  const state = useAsync(load, [load]);
  const [selectedId, setSelectedId] = useState('');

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

  const cost = useMemo(
    () => (ws && activeHamper ? costHamper(activeHamper, activeLines, ws.itemsById, activeGroups, ws.items) : null),
    [ws, activeHamper, activeLines, activeGroups],
  );
  const weight = useMemo(
    () => (ws && activeHamper ? checkWeight(activeHamper, activeLines, ws.itemsById) : null),
    [ws, activeHamper, activeLines],
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="Costing slip"
        subtitle="Printable per-hamper and per-group costing breakdown"
        actions={
          <Button variant="secondary" onClick={() => window.print()}>
            Print slip
          </Button>
        }
      />

      <DataState
        state={state}
        isEmpty={(d) => d.hampers.length === 0}
        empty={<EmptyState title="No hampers">Nothing to cost yet.</EmptyState>}
      >
        {(data) =>
          activeHamper && cost && weight ? (
            <div className="space-y-5">
              <div className="max-w-xs">
                <Select
                  aria-label="Select hamper for costing slip"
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

              <StatStrip>
                <Stat
                  label="Per-hamper cost"
                  value={formatMoney(cost.perHamperCost)}
                  hint={`Budget ${formatMoney(activeHamper.budget)}`}
                />
                <Stat
                  label="Total weight"
                  value={`${weight.totalWeightG} g`}
                  hint={`${weight.tier} · ${formatMoney(weight.freightCost)} freight`}
                />
                <Stat
                  label="Batch total"
                  value={formatMoney(roundCents(cost.perHamperCost * activeHamper.qty))}
                  hint={`${activeHamper.qty} hampers`}
                />
                <Stat
                  label="Variance"
                  value={cost.overBudgetBy > 0 ? `+${formatMoney(cost.overBudgetBy)}` : 'On budget'}
                  hint={cost.overBudgetBy > 0 ? 'Over per-hamper budget' : 'Within cap'}
                />
              </StatStrip>

              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Line item</Th>
                      <Th numeric>Total units</Th>
                      <Th numeric>Unit cost</Th>
                      <Th numeric>Weight</Th>
                      <Th>Tier</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {cost.lines.map((l) => (
                      <Tr key={l.lineId}>
                        <Td className="font-medium">{l.item.itemName}</Td>
                        <Td numeric>{l.totalUnits}</Td>
                        <Td numeric>{formatMoney(l.unitCost)}</Td>
                        <Td numeric>{l.item.weightG} g</Td>
                        <Td>
                          {l.moqBlocked ? (
                            <Badge tone="bad">MOQ blocked</Badge>
                          ) : l.priceBreakApplied ? (
                            <Badge tone="ok">Break</Badge>
                          ) : (
                            <Badge tone="info">Base</Badge>
                          )}
                        </Td>
                      </Tr>
                    ))}
                    <Tr>
                      <Td className="text-muted">Wicker basket + wrap & shred</Td>
                      <Td numeric>{activeHamper.qty}</Td>
                      <Td numeric>{formatMoney(cost.basketCost + cost.wrapCost)}</Td>
                      <Td numeric>{weight.basketWeightG} g</Td>
                      <Td>
                        <Badge tone="info">Packaging</Badge>
                      </Td>
                    </Tr>
                  </tbody>
                </Table>
              </TableWrap>

              {activeGroups.length > 0 && (
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Recipient group</Th>
                        <Th>Country</Th>
                        <Th numeric>Headcount</Th>
                        <Th numeric>Group total</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {activeGroups.map((g) => (
                        <Tr key={g.id}>
                          <Td className="font-medium">{g.label}</Td>
                          <Td>{g.country}</Td>
                          <Td numeric>{g.headcount}</Td>
                          <Td numeric>{formatMoney(roundCents(cost.perHamperCost * g.headcount))}</Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              )}
            </div>
          ) : null
        }
      </DataState>
    </div>
  );
}
