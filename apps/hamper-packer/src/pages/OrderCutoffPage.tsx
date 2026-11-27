import { useCallback, useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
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

import { HAMPER_CONFIG } from '../domain/config';
import { computeLeadTimes } from '../domain/rules';
import { loadHamperWorkspace } from '../domain/store';
import type { Schema } from '../model';

export function OrderCutoffPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadHamperWorkspace(store), [store]);
  const state = useAsync(load, [load]);
  const [selectedId, setSelectedId] = useState('');
  const nowIso = useMemo(() => new Date().toISOString(), []);

  const ws = state.data;
  const hampers = ws?.hampers ?? [];
  const activeHamper = hampers.find((h) => h.id === selectedId) ?? hampers[0] ?? null;
  const activeLines = useMemo(
    () => (ws && activeHamper ? ws.lines.filter((l) => l.hamperId === activeHamper.id) : []),
    [ws, activeHamper],
  );

  const report = useMemo(
    () => (ws && activeHamper ? computeLeadTimes(activeHamper, activeLines, ws.itemsById, nowIso) : null),
    [ws, activeHamper, activeLines, nowIso],
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="Order cut-off"
        subtitle={`Business-day lead times minus ${HAMPER_CONFIG.PACK_DAYS} packing days before delivery`}
      />

      <DataState
        state={state}
        isEmpty={(d) => d.hampers.length === 0}
        empty={<EmptyState title="No hampers">Nothing scheduled yet.</EmptyState>}
      >
        {(data) =>
          activeHamper && report ? (
            <div className="space-y-5">
              <div className="max-w-xs">
                <Select
                  aria-label="Select hamper for order cut-off"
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

              <StatStrip>
                <Stat label="Deliver by" value={report.deliverBy} hint="Client target" />
                <Stat label="Order by" value={report.orderBy} hint={`${report.maxLeadDays}d lead + ${HAMPER_CONFIG.PACK_DAYS}d pack`} />
                <Stat label="Late items" value={String(report.lateItems.length)} hint="Past cut-off today" />
              </StatStrip>

              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Item</Th>
                      <Th>Supplier</Th>
                      <Th numeric>Lead (bus. days)</Th>
                      <Th>Order by</Th>
                      <Th>Status</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {report.items.map((row) => (
                      <Tr key={row.item.id}>
                        <Td className="font-medium">{row.item.itemName}</Td>
                        <Td className="text-muted">{row.item.supplier}</Td>
                        <Td numeric>{row.item.leadDays}d</Td>
                        <Td className="font-mono text-sm">{row.orderBy}</Td>
                        <Td>
                          <Badge tone={row.isLate ? 'bad' : 'ok'}>
                            {row.isLate ? 'Late — past cut-off' : 'On time'}
                          </Badge>
                        </Td>
                      </Tr>
                    ))}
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
