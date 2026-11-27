import { formatMoney, type CostSummary, type LeadTimeReport, type PackResult, type WeightReport } from '../domain/rules';
import type { Group, Hamper, ItemCategory } from '../model';

export type BasketLens = 'category' | 'cost' | 'weight' | 'lead' | 'restriction';

interface BasketStageProps {
  hamper: Hamper;
  pack: PackResult;
  cost: CostSummary;
  weight: WeightReport;
  lead: LeadTimeReport;
  groups: Group[];
  lens: BasketLens;
  focusedItemId: string | null;
  onSelectItem: (itemId: string | null) => void;
}

const CAT_COLORS: Record<ItemCategory, string> = {
  sweet: '#c87d55',
  savoury: '#7b8c52',
  drink: '#5a7684',
  local: '#b59449',
  treat: '#9a6b78',
  card: '#8c8478',
  'non-food': '#6e7c74',
};

export function BasketStage({
  hamper,
  pack,
  cost,
  weight,
  lead,
  groups,
  lens,
  focusedItemId,
  onSelectItem,
}: BasketStageProps) {
  const maxInnerW = 480;
  const maxInnerD = 360;
  const scale = Math.min(maxInnerW / hamper.basketWMm, maxInnerD / hamper.basketDMm);
  const innerW = Math.round(hamper.basketWMm * scale);
  const innerD = Math.round(hamper.basketDMm * scale);
  const rim = 22;
  const basketX = 68;
  const basketY = Math.round((540 - (innerD + rim * 2)) / 2);

  const counterX = basketX + innerW + rim * 2 + 44;

  const isRestricted = (alcohol: boolean, halal: boolean) =>
    groups.some((g) => (g.noAlcohol && alcohol) || (g.halalOnly && !halal));

  const unitCostByItem = new Map(cost.lines.map((l) => [l.item.id, l.unitCost]));
  const lateItemIds = new Set(lead.lateItems.map((l) => l.item.id));

  return (
    <div className="relative flex h-full w-[calc(100%-var(--side-w,0px))] items-center justify-center overflow-hidden p-4 md:p-8 select-none">
      <svg
        viewBox="0 0 920 560"
        role="img"
        aria-label={`Top-down wicker basket for ${hamper.hamperName}, ${pack.placements.length} items packed, ${pack.overflow.length} on counter`}
        className="h-auto max-h-[calc(100vh-148px)] w-full max-w-[960px]"
      >
        <defs>
          {/* Woven wicker pattern */}
          <pattern id="hp-wicker" width="16" height="16" patternUnits="userSpaceOnUse">
            <rect width="16" height="16" fill="#b79664" />
            <rect x="0" y="0" width="8" height="7" rx="1" fill="#c9ab7a" />
            <rect x="8" y="8" width="8" height="7" rx="1" fill="#c9ab7a" />
            <rect x="8" y="0" width="8" height="7" rx="1" fill="#9c7c4c" />
            <rect x="0" y="8" width="8" height="7" rx="1" fill="#9c7c4c" />
          </pattern>

          {/* Paper shred bed pattern */}
          <pattern id="hp-shred" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M2 6 Q 8 2, 14 8 T 22 6 M4 18 Q 10 14, 16 20 T 24 18"
              fill="none"
              stroke="var(--color-border, #c8bfa8)"
              strokeWidth="1.2"
              opacity="0.45"
            />
          </pattern>

          {/* Diagonal hatch for restricted items */}
          <pattern id="hp-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke="var(--color-fg, #1c1917)" strokeWidth="2" opacity="0.45" />
          </pattern>

          <filter id="hp-shadow" x="-8%" y="-8%" width="118%" height="120%">
            <feDropShadow dx="2" dy="6" stdDeviation="6" floodColor="#1a1610" floodOpacity="0.18" />
          </filter>
        </defs>

        {/* Packing bench tabletop */}
        <rect x="0" y="0" width="920" height="560" rx="18" fill="var(--color-surface-2, #efece4)" opacity="0.6" />

        {/* Basket dimension callouts */}
        <text
          x={basketX + (innerW + rim * 2) / 2}
          y={basketY - 12}
          textAnchor="middle"
          fill="var(--color-muted, #6a675c)"
          fontSize="11"
          fontFamily="monospace"
        >
          {hamper.basketWMm} mm W × {hamper.basketDMm} mm D × {hamper.basketHMm} mm H · {pack.usedAreaPct}% floor used
        </text>

        {/* Outer woven wicker rim */}
        <g filter="url(#hp-shadow)">
          <rect
            x={basketX}
            y={basketY}
            width={innerW + rim * 2}
            height={innerD + rim * 2}
            rx="18"
            fill="url(#hp-wicker)"
            stroke="#7d623b"
            strokeWidth="2"
          />
          {/* Inner basket cavity */}
          <rect
            x={basketX + rim}
            y={basketY + rim}
            width={innerW}
            height={innerD}
            rx="8"
            fill="var(--color-surface, #f8f5ee)"
            stroke="#8c7148"
            strokeWidth="1.5"
          />
          {/* Paper shred bed */}
          <rect
            x={basketX + rim}
            y={basketY + rim}
            width={innerW}
            height={innerD}
            rx="8"
            fill="url(#hp-shred)"
          />
        </g>

        {/* Placed items inside basket */}
        <g transform={`translate(${basketX + rim}, ${basketY + rim})`}>
          {pack.placements.map((p) => {
            const x = p.xMm * scale;
            const y = p.yMm * scale;
            const w = p.wMm * scale;
            const d = p.dMm * scale;
            const isRound = p.item.category === 'drink' || (p.wMm === p.dMm && p.wMm <= 86);
            const restricted = isRestricted(p.item.alcohol, p.item.halal);
            const isLate = lateItemIds.has(p.item.id);
            const isFocused = focusedItemId === p.item.id;
            const unitCost = unitCostByItem.get(p.item.id) ?? p.item.costEx;

            let fill = CAT_COLORS[p.item.category];
            if (lens === 'restriction' && restricted) fill = '#8a8880';
            else if (lens === 'lead' && isLate) fill = '#b85437';
            else if (lens === 'cost' && unitCost >= 11) fill = '#9a6835';

            const labelText =
              lens === 'cost'
                ? formatMoney(unitCost)
                : lens === 'weight'
                  ? `${p.item.weightG}g`
                  : lens === 'lead'
                    ? `${p.item.leadDays}d`
                    : p.item.itemName.split(' ').slice(0, 2).join(' ');

            return (
              <g
                key={`${p.lineId}-${p.instanceIndex}`}
                onClick={() => onSelectItem(isFocused ? null : p.item.id)}
                className="cursor-pointer"
                data-testid={`packed-item-${p.item.id}`}
              >
                {isRound ? (
                  <g>
                    <circle
                      cx={x + w / 2 + 2}
                      cy={y + d / 2 + 3}
                      r={Math.min(w, d) / 2 - 3}
                      fill="#1a1610"
                      opacity="0.16"
                    />
                    <circle
                      cx={x + w / 2}
                      cy={y + d / 2}
                      r={Math.min(w, d) / 2 - 3}
                      fill={fill}
                      stroke={isFocused ? '#1c1917' : '#ffffff'}
                      strokeWidth={isFocused ? 2.5 : 1.4}
                    />
                    <circle
                      cx={x + w / 2}
                      cy={y + d / 2}
                      r={Math.max(8, Math.min(w, d) / 2 - 11)}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="0.9"
                      opacity="0.5"
                    />
                    {restricted && (
                      <circle
                        cx={x + w / 2}
                        cy={y + d / 2}
                        r={Math.min(w, d) / 2 - 3}
                        fill="url(#hp-hatch)"
                      />
                    )}
                  </g>
                ) : (
                  <g>
                    <rect
                      x={x + 4}
                      y={y + 5}
                      width={Math.max(10, w - 6)}
                      height={Math.max(10, d - 6)}
                      rx="6"
                      fill="#1a1610"
                      opacity="0.14"
                    />
                    <rect
                      x={x + 2}
                      y={y + 2}
                      width={Math.max(10, w - 6)}
                      height={Math.max(10, d - 6)}
                      rx="6"
                      fill={fill}
                      stroke={isFocused ? '#1c1917' : '#ffffff'}
                      strokeWidth={isFocused ? 2.5 : 1.4}
                    />
                    {restricted && (
                      <rect
                        x={x + 2}
                        y={y + 2}
                        width={Math.max(10, w - 6)}
                        height={Math.max(10, d - 6)}
                        rx="6"
                        fill="url(#hp-hatch)"
                      />
                    )}
                  </g>
                )}

                <text
                  x={x + w / 2}
                  y={y + d / 2 + 3}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="700"
                >
                  {labelText.slice(0, 14)}
                </text>
              </g>
            );
          })}
        </g>

        {/* Counter area for overflow items */}
        <g transform={`translate(${counterX}, ${basketY})`}>
          <text x="0" y="-12" fill="var(--color-muted, #6a675c)" fontSize="11" fontWeight="600" letterSpacing="0.1em">
            COUNTER ({pack.overflow.length} OVERFLOW)
          </text>
          <rect
            x="0"
            y="0"
            width={Math.max(180, 920 - counterX - 28)}
            height={innerD + rim * 2}
            rx="12"
            fill="var(--color-surface, #faf8f3)"
            stroke="var(--color-border, #d8d4c8)"
            strokeWidth="1.2"
            strokeDasharray="5 4"
          />

          {pack.overflow.length === 0 ? (
            <text
              x={Math.max(90, (920 - counterX - 28) / 2)}
              y={(innerD + rim * 2) / 2}
              textAnchor="middle"
              fill="var(--color-muted, #6a675c)"
              fontSize="12"
            >
              Everything fits inside
            </text>
          ) : (
            pack.overflow.slice(0, 4).map((ov, idx) => (
              <g
                key={`${ov.lineId}-${ov.instanceIndex}`}
                transform={`translate(14, ${18 + idx * 78})`}
                onClick={() => onSelectItem(ov.item.id)}
                className="cursor-pointer"
                data-testid={`overflow-item-${ov.item.id}`}
              >
                <rect
                  x="0"
                  y="0"
                  width={Math.max(152, 920 - counterX - 56)}
                  height="64"
                  rx="8"
                  fill="var(--color-surface-2, #f3efe6)"
                  stroke="#d97706"
                  strokeWidth="1.8"
                  strokeDasharray="4 3"
                />
                <text x="12" y="24" fill="var(--color-fg, #1c1917)" fontSize="11.5" fontWeight="600">
                  {ov.item.itemName.slice(0, 22)}
                </text>
                <text x="12" y="42" fill="#b45309" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                  +{ov.overflowMm} mm ({ov.reason})
                </text>
                <text x="12" y="56" fill="var(--color-muted, #6a675c)" fontSize="9.5" fontFamily="monospace">
                  {ov.item.wMm}×{ov.item.dMm}×{ov.item.hMm} mm
                </text>
              </g>
            ))
          )}
        </g>

        {/* Bottom summary strip on stage */}
        <g transform={`translate(${basketX}, ${basketY + innerD + rim * 2 + 28})`}>
          <text x="0" y="0" fill="var(--color-fg, #1c1917)" fontSize="12" fontWeight="600" fontFamily="monospace">
            Cost: {formatMoney(cost.perHamperCost)} / budget {formatMoney(hamper.budget)}
            {cost.overBudgetBy > 0 ? ` (+${formatMoney(cost.overBudgetBy)} over)` : ' (within budget)'}
          </text>
          <text x="430" y="0" fill="var(--color-muted, #6a675c)" fontSize="12" fontFamily="monospace">
            Weight: {weight.totalWeightG}g ({weight.tier}) · Order by {lead.orderBy}
          </text>
        </g>
      </svg>
    </div>
  );
}
