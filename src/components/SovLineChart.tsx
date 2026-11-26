import React, { useMemo, useState } from 'react';
import { BrandConfig, HistoricalSnapshot } from '../types/geo';

interface SovLineChartProps {
  snapshots: HistoricalSnapshot[];
  brandConfig: BrandConfig;
}

type MetricKey = 'mentionRate' | 'citationRate' | 'shareOfVoice';

const METRIC_LABELS: Record<MetricKey, string> = {
  mentionRate: '言及率 (%)',
  citationRate: 'URL引用率 (%)',
  shareOfVoice: '露出シェア (%)',
};

export const SovLineChart: React.FC<SovLineChartProps> = ({
  snapshots,
  brandConfig,
}) => {
  const [metric, setMetric] = useState<MetricKey>('mentionRate');
  const [hiddenBrands, setHiddenBrands] = useState<Record<string, boolean>>({});
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const seriesMeta = useMemo(() => {
    const ownColor = '#C5A572';
    return [
      { id: 'own', name: brandConfig.brandName, color: ownColor, isOwn: true },
      ...brandConfig.competitors.map((c) => ({
        id: c.id,
        name: c.name,
        color: c.color,
        isOwn: false,
      })),
    ];
  }, [brandConfig]);

  const toggleBrand = (id: string) => {
    setHiddenBrands((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const width = 720;
  const height = 248;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxY = metric === 'shareOfVoice' ? 60 : 100;
  const yTicks = metric === 'shareOfVoice' ? [0, 15, 30, 45, 60] : [0, 25, 50, 75, 100];

  const getX = (index: number) => {
    if (snapshots.length <= 1) return padLeft + plotW / 2;
    return padLeft + (index / (snapshots.length - 1)) * plotW;
  };

  const getY = (val: number) => {
    const clamped = Math.max(0, Math.min(maxY, val));
    return padTop + plotH - (clamped / maxY) * plotH;
  };

  const getValue = (snap: HistoricalSnapshot, brandId: string): number => {
    const found = snap.brands.find((b) => b.brandId === brandId);
    if (!found) return 0;
    return found[metric];
  };

  const activeIdx = hoverIdx !== null ? hoverIdx : snapshots.length - 1;
  const activeSnap = snapshots[activeIdx];

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            露出率（Share of Voice）時系列推移
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            計測日ごとの自社・競合AI露出パフォーマンス推移
          </p>
        </div>

        {/* Segmented Metric Switcher */}
        <div
          className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
          role="tablist"
          aria-label="表示指標の切り替え"
        >
          {(Object.keys(METRIC_LABELS) as MetricKey[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={metric === key}
              onClick={() => setMetric(key)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                metric === key
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {METRIC_LABELS[key]}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Line Chart */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible select-none"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="lexusGoldArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C5A572" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#C5A572" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-[var(--border-hairline)]"
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[var(--text-muted)] text-[10px] font-mono tabular-nums"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Hover Vertical Crosshair */}
          {activeSnap && (
            <line
              x1={getX(activeIdx)}
              y1={padTop}
              x2={getX(activeIdx)}
              y2={padTop + plotH}
              stroke="currentColor"
              className="text-[var(--text-muted)] opacity-35"
              strokeDasharray="2 2"
            />
          )}

          {/* Brand Series Lines (Competitors first, LEXUS on top) */}
          {[...seriesMeta]
            .sort((a, b) => Number(a.isOwn) - Number(b.isOwn))
            .map((series) => {
              if (hiddenBrands[series.id] || snapshots.length === 0) return null;

              const points = snapshots.map((snap, i) => ({
                x: getX(i),
                y: getY(getValue(snap, series.id)),
              }));

              const linePath = points
                .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                .join(' ');

              const areaPath =
                series.isOwn && points.length > 1
                  ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
                      padTop + plotH
                    ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
                  : null;

              return (
                <g key={series.id}>
                  {areaPath && <path d={areaPath} fill="url(#lexusGoldArea)" />}
                  <path
                    d={linePath}
                    fill="none"
                    stroke={series.color}
                    strokeWidth={series.isOwn ? 2.6 : 1.7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={series.isOwn ? 1 : 0.82}
                  />
                  {points.map((p, idx) => {
                    const isHoveredPoint = idx === activeIdx;
                    return (
                      <circle
                        key={`${series.id}-${idx}`}
                        cx={p.x}
                        cy={p.y}
                        r={isHoveredPoint ? (series.isOwn ? 4.5 : 3.5) : series.isOwn ? 2.5 : 0}
                        fill={series.color}
                        stroke="var(--bg-surface)"
                        strokeWidth={1.5}
                      />
                    );
                  })}
                </g>
              );
            })}

          {/* X-Axis Labels */}
          {snapshots.map((snap, i) => (
            <text
              key={snap.date}
              x={getX(i)}
              y={height - 6}
              textAnchor="middle"
              className={`text-[10px] font-mono tabular-nums ${
                i === activeIdx
                  ? 'fill-[var(--text-primary)] font-semibold'
                  : 'fill-[var(--text-muted)]'
              }`}
            >
              {snap.label}
            </text>
          ))}

          {/* Invisible Hover Hit Columns */}
          {snapshots.map((snap, i) => {
            const colW =
              snapshots.length > 1 ? plotW / (snapshots.length - 1) : plotW;
            const xStart = Math.max(padLeft, getX(i) - colW / 2);
            return (
              <rect
                key={`hit-${snap.date}`}
                x={xStart}
                y={padTop}
                width={colW}
                height={plotH + padBottom}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>
      </div>

      {/* Interactive Legend + Active Date Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {seriesMeta.map((series) => {
            const isHidden = Boolean(hiddenBrands[series.id]);
            const val = activeSnap ? getValue(activeSnap, series.id) : 0;
            return (
              <button
                key={series.id}
                type="button"
                onClick={() => toggleBrand(series.id)}
                className={`inline-flex items-center gap-1.5 text-xs transition-opacity whitespace-nowrap ${
                  isHidden ? 'opacity-40 line-through' : 'opacity-100'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-xs shrink-0"
                  style={{ backgroundColor: series.color }}
                />
                <span
                  className={
                    series.isOwn
                      ? 'font-semibold text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }
                >
                  {series.name}
                </span>
                <span className="font-mono tabular-nums text-[var(--text-muted)]">
                  {val.toFixed(0)}%
                </span>
              </button>
            );
          })}
        </div>

        {activeSnap && (
          <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
            選択日: {activeSnap.date}
          </span>
        )}
      </div>
    </div>
  );
};
