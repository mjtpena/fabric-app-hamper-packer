import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  EmptyState,
  Legend,
  LensBar,
  StagePage,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type TodayItem,
} from '@x10/shared/ui';

import {
  checkComposition,
  checkWeight,
  computeLeadTimes,
  costHamper,
  formatMoney,
  packs,
} from '../domain/rules';
import { loadHamperWorkspace } from '../domain/store';
import type { Schema } from '../model';
import { BasketStage, type BasketLens } from '../stage/BasketStage';

type ViewRole = 'lead' | 'procurement';

const LENSES: { value: BasketLens; label: string; key: string }[] = [
  { value: 'category', label: 'Category', key: '1' },
  { value: 'cost', label: 'Cost', key: '2' },
  { value: 'weight', label: 'Weight', key: '3' },
  { value: 'lead', label: 'Lead time', key: '4' },
  { value: 'restriction', label: 'Restriction', key: '5' },
];

const VIEW_ROLES: { value: ViewRole; label: string }[] = [
  { value: 'lead', label: 'Account lead' },
  { value: 'procurement', label: 'Procurement' },
];

export function HomePage() {
  const { store } = useApp<Schema>();
  const navigate = useNavigate();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<BasketLens>('category');
  const [viewAs, setViewAs] = useState<ViewRole>('lead');
  const [selectedHamperId, setSelectedHamperId] = useState<string | null>(null);
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);

  const load = useCallback(() => loadHamperWorkspace(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const nowIso = useMemo(() => new Date().toISOString(), []);

  useHotkeys({
    '1': () => setLens('category'),
    '2': () => setLens('cost'),
    '3': () => setLens('weight'),
    '4': () => setLens('lead'),
    '5': () => setLens('restriction'),
    v: () => setViewAs((p) => (p === 'lead' ? 'procurement' : 'lead')),
  });

  const ws = state.data;
  const hampers = ws?.hampers ?? [];
  const activeHamper = hampers.find((h) => h.id === selectedHamperId) ?? hampers[0] ?? null;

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
  const comp = useMemo(
    () => (ws && activeHamper ? checkComposition(activeLines, ws.itemsById, activeGroups, ws.items) : null),
    [ws, activeHamper, activeLines, activeGroups],
  );
  const weight = useMemo(
    () => (ws && activeHamper ? checkWeight(activeHamper, activeLines, ws.itemsById) : null),
    [ws, activeHamper, activeLines],
  );
  const lead = useMemo(
    () => (ws && activeHamper ? computeLeadTimes(activeHamper, activeLines, ws.itemsById, nowIso) : null),
    [ws, activeHamper, activeLines, nowIso],
  );

  const todayItems = useMemo<TodayItem[]>(() => {
    if (!activeHamper || !pack || !cost || !comp || !lead) return [];
    const items: TodayItem[] = [];

    if (cost.overBudgetBy > 0) {
      items.push({
        id: 'budget',
        title: `${formatMoney(cost.overBudgetBy)} over budget`,
        meta: cost.savingSubstitute
          ? `Swap ${cost.savingSubstitute.replaceItem.itemName.split(' ')[0]} → save ${formatMoney(cost.savingSubstitute.savingPerHamper)}`
          : `Per-hamper ${formatMoney(cost.perHamperCost)} vs ${formatMoney(activeHamper.budget)}`,
        severity: 'bad',
      });
    }

    if (pack.overflow.length > 0) {
      items.push({
        id: `overflow-${pack.overflow[0].item.id}`,
        title: `${pack.overflow.length} item${pack.overflow.length === 1 ? '' : 's'} on counter`,
        meta: `${pack.overflow[0].item.itemName} (+${pack.overflow[0].overflowMm} mm)`,
        severity: 'warn',
      });
    }

    if (lead.lateItems.length > 0) {
      items.push({
        id: `late-${lead.lateItems[0].item.id}`,
        title: `${lead.lateItems.length} item past order-by`,
        meta: `${lead.lateItems[0].item.itemName} (${lead.lateItems[0].item.leadDays}d lead)`,
        severity: 'bad',
      });
    }

    if (comp.restrictionIssues.length > 0) {
      const first = comp.restrictionIssues[0];
      items.push({
        id: `restrict-${first.item.id}`,
        title: `${comp.restrictionIssues.length} group restriction flag${comp.restrictionIssues.length === 1 ? '' : 's'}`,
        meta: `${first.groupLabel}: ${first.item.itemName}`,
        severity: 'warn',
      });
    }

    if (cost.moqBlockedCount > 0) {
      items.push({
        id: 'moq',
        title: `${cost.moqBlockedCount} MOQ shortfall${cost.moqBlockedCount === 1 ? '' : 's'}`,
        meta: `Order qty ${activeHamper.qty} below supplier MOQ`,
        severity: 'warn',
      });
    }

    return items.slice(0, 5);
  }, [activeHamper, pack, cost, comp, lead]);

  const handleTodaySelect = (item: TodayItem) => {
    if (item.id.startsWith('overflow-')) {
      setFocusedItemId(item.id.replace('overflow-', ''));
    } else if (item.id.startsWith('late-')) {
      setLens('lead');
      setFocusedItemId(item.id.replace('late-', ''));
    } else if (item.id.startsWith('restrict-')) {
      setLens('restriction');
      setFocusedItemId(item.id.replace('restrict-', ''));
    } else if (item.id === 'budget') {
      setLens('cost');
    } else if (item.id === 'moq') {
      navigate('/catalogue');
    }
  };

  if (!activeHamper || !pack || !cost || !weight || !lead) {
    return (
      <div className="p-6">
        <DataState
          state={state}
          isEmpty={(d) => d.hampers.length === 0}
          empty={<EmptyState title="No hampers">Create a client hamper to begin packing.</EmptyState>}
        >
          {() => null}
        </DataState>
      </div>
    );
  }

  return (
    <StagePage
      label="Wicker basket"
      view={view}
      title={activeHamper.hamperName}
      meta={`${activeHamper.qty} units · ${formatMoney(cost.perHamperCost)} / hamper · ${weight.totalWeightG}g`}
      breadcrumb={hampers.map((h) => ({
        label: `${h.tier} (${h.qty})`,
        onClick: () => {
          setSelectedHamperId(h.id);
          setFocusedItemId(null);
        },
      }))}
      topRight={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="primary" onClick={() => navigate('/bench')}>
            Pack bench
          </Button>
          <ViewToggle value={view} onChange={setView} stageLabel="Basket" glass={view === 'stage'} />
        </div>
      }
      lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
      legend={
        <Legend
          title="Basket key"
          collapsible
          items={[
            { label: 'Packed in basket', color: '#7b8c52' },
            { label: 'Overflow on counter', color: '#d97706' },
            { label: 'Restricted (hatched)', color: '#8a8880' },
            { label: 'Past order-by', color: '#b85437' },
          ]}
        />
      }
      bottomRight={<ViewAsSwitch options={VIEW_ROLES} value={viewAs} onChange={setViewAs} />}
      side={<TodayPanel bare items={todayItems} onSelect={handleTodaySelect} />}
      sideCount={todayItems.length}
      stage={
        <BasketStage
          hamper={activeHamper}
          pack={pack}
          cost={cost}
          weight={weight}
          lead={lead}
          groups={activeGroups}
          lens={lens}
          focusedItemId={focusedItemId}
          onSelectItem={setFocusedItemId}
        />
      }
      list={
        <div className="mx-auto max-w-5xl space-y-5 p-4 md:p-6">
          <StatStrip>
            <Stat
              label="Per-hamper cost"
              value={formatMoney(cost.perHamperCost)}
              hint={`Budget ${formatMoney(activeHamper.budget)}`}
            />
            <Stat
              label="Total weight"
              value={`${weight.totalWeightG} g`}
              hint={`${weight.tier} (${formatMoney(weight.freightCost)})`}
            />
            <Stat label="Basket fit" value={`${pack.placements.length} / ${pack.placements.length + pack.overflow.length}`} hint={`${pack.overflow.length} overflow`} />
            <Stat label="Order by" value={lead.orderBy} hint={`${lead.maxLeadDays}d max lead`} />
          </StatStrip>

          <TableWrap>
            <Table>
              <thead>
                <Tr>
                  <Th>Item</Th>
                  <Th>Category</Th>
                  <Th numeric>Unit cost</Th>
                  <Th numeric>Weight</Th>
                  <Th>Status</Th>
                </Tr>
              </thead>
              <tbody>
                {cost.lines.map((line) => (
                  <Tr key={line.lineId}>
                    <Td className="font-medium">{line.item.itemName}</Td>
                    <Td>{line.item.category}</Td>
                    <Td numeric>{formatMoney(line.unitCost)}</Td>
                    <Td numeric>{line.item.weightG} g</Td>
                    <Td>
                      {line.moqBlocked ? (
                        <Badge tone="bad">MOQ short ({line.moqShortfall})</Badge>
                      ) : line.priceBreakApplied ? (
                        <Badge tone="ok">Break price</Badge>
                      ) : (
                        <Badge tone="info">Standard</Badge>
                      )}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        </div>
      }
    />
  );
}
