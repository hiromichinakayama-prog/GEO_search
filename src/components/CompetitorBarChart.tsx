import React from 'react';
import { BrandConfig } from '../types/geo';
import { DashboardKpis } from '../utils/analytics';

interface CompetitorBarChartProps {
  kpis: DashboardKpis;
  brandConfig: BrandConfig;
}

export const CompetitorBarChart: React.FC<CompetitorBarChartProps> = ({
  kpis,
  brandConfig,
}) => {
  const sorted = [...kpis.brandComparisons].sort(
    (a, b) => b.citationRate - a.citationRate || b.mentionRate - a.mentionRate
  );

  const getColor = (brandId: string) => {
    if (brandId === 'own') return '#C5A572';
    return (
      brandConfig.competitors.find((c) => c.id === brandId)?.color || '#64748B'
    );
  };

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            ブランド別 引用・言及率比較
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            対象 {kpis.measuredCount} クエリにおける最新露出比較
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-[var(--text-secondary)]/45" />
            <span>言及率</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-[#C5A572]" />
            <span>公式URL引用率</span>
          </span>
        </div>
      </div>

      <div className="space-y-4 py-1">
        {sorted.map((brand) => {
          const isOwn = brand.brandId === 'own';
          const brandColor = getColor(brand.brandId);

          return (
            <div key={brand.brandId} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2 w-2 rounded-xs shrink-0"
                    style={{ backgroundColor: brandColor }}
                  />
                  <span
                    className={`truncate ${
                      isOwn
                        ? 'font-semibold text-[var(--text-primary)]'
                        : 'font-medium text-[var(--text-secondary)]'
                    }`}
                  >
                    {brand.brandName}
                  </span>
                  {isOwn && (
                    <span className="text-[11px] text-[var(--accent-gold)] font-medium">
                      自社
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 font-mono tabular-nums text-[11px] shrink-0">
                  <span className="text-[var(--text-secondary)]">
                    言及 {brand.mentionRate.toFixed(0)}%
                  </span>
                  <span className="text-[var(--text-muted)]" aria-hidden="true">
                    /
                  </span>
                  <span
                    className={
                      isOwn
                        ? 'font-semibold text-[var(--accent-gold)]'
                        : 'text-[var(--text-primary)]'
                    }
                  >
                    引用 {brand.citationRate.toFixed(0)}%
                  </span>
                </div>
              </div>

              {/* Dual Bar Track */}
              <div className="space-y-1">
                <div className="h-2 w-full rounded-sm bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-sm transition-all duration-300"
                    style={{
                      width: `${Math.max(brand.mentionRate, 2)}%`,
                      backgroundColor: isOwn
                        ? 'rgba(197, 165, 114, 0.45)'
                        : 'rgba(148, 163, 184, 0.35)',
                    }}
                  />
                </div>
                <div className="h-2 w-full rounded-sm bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-sm transition-all duration-300"
                    style={{
                      width: `${Math.max(brand.citationRate, 2)}%`,
                      backgroundColor: brandColor,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
        <span>自社ドメイン: {brandConfig.domain}</span>
        <span className="font-mono tabular-nums">
          自社シェア {kpis.ownSovShare.toFixed(1)}%
        </span>
      </div>
    </div>
  );
};
