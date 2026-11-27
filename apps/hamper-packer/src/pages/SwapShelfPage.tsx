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
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { checkComposition, formatMoney } from '../domain/rules';
import { loadHamperWorkspace, swapLineItem } from '../domain/store';
import type { Schema } from '../model';

export function SwapShelfPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadHamperWorkspace(store), [store]);
  const state = useAsync(load, [load]);

  const [selectedId, setSelectedId] = useState('');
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

  const comp = useMemo(
    () => (ws && activeHamper ? checkComposition(activeLines, ws.itemsById, activeGroups, ws.items) : null),
    [ws, activeHamper, activeLines, activeGroups],
  );

  const handleSwap = async (oldItemId: string, newItemId: string) => {
    if (!activeHamper) return;
    const line = activeLines.find((l) => l.itemId === oldItemId);
    if (!line) return;
    setError(null);
    setBusy(true);
    try {
      await swapLineItem(store, me, activeHamper, line, newItemId);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not swap item.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="Swap shelf"
        subtitle="Compliant same-category substitutes for no-alcohol and halal-only groups"
      />

      <InlineError error={error} />

      <DataState
        state={state}
        isEmpty={(d) => d.hampers.length === 0}
        empty={<EmptyState title="No hampers">Nothing to check yet.</EmptyState>}
      >
        {(data) =>
          activeHamper && comp ? (
            <div className="space-y-5">
              <div className="max-w-xs">
                <Select
                  aria-label="Select hamper for swap shelf"
                  value={activeHamper.id}
                  onChange={(e) => setSelectedId(e.target.value)}
                >
                  {data.hampers.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.hamperName}
                    </option>
                  ))}
                </Select>
              </div>

              {comp.restrictionIssues.length === 0 ? (
                <EmptyState title="All groups compliant">
                  Every item in {activeHamper.hamperName} passes all recipient group restrictions.
                </EmptyState>
              ) : (
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Group</Th>
                        <Th>Flagged item</Th>
                        <Th>Rule</Th>
                        <Th>Proposed substitute</Th>
                        <Th>Action</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {comp.restrictionIssues.map((issue, idx) => (
                        <Tr key={`${issue.groupId}-${issue.item.id}-${idx}`}>
                          <Td className="font-medium">{issue.groupLabel}</Td>
                          <Td>{issue.item.itemName}</Td>
                          <Td>
                            <Badge tone="warn">
                              {issue.reason === 'noAlcohol' ? 'No alcohol' : 'Halal only'}
                            </Badge>
                          </Td>
                          <Td>
                            {issue.substitute
                              ? `${issue.substitute.itemName} (${formatMoney(issue.substitute.costEx)})`
                              : 'None in catalogue'}
                          </Td>
                          <Td>
                            {issue.substitute && (
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={busy}
                                onClick={() => handleSwap(issue.item.id, issue.substitute!.id)}
                              >
                                Swap in
                              </Button>
                            )}
                          </Td>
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
