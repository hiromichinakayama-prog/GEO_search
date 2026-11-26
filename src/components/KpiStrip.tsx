import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { BrandConfig } from '../types/geo';
import { DashboardKpis } from '../utils/analytics';

interface KpiStripProps {
  kpis: DashboardKpis;
  brandConfig: BrandConfig;
}

const DeltaIndicator: React.FC<{
  value: number | null;
  suffix?: string;
  invertGood?: boolean;
}> = ({ value, suffix = '%', invertGood = false }) => {
  if (value === null || Number.isNaN(value)) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
        <Minus className="h-3 w-3" />
        <span>前回比 —</span>
      </span>
    );
  }

  if (value === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[var(--text-muted)]">
        <Minus className="h-3 w-3" />
        <span>±0{suffix}</span>
      </span>
    );
  }

  const isPositive = invertGood ? value > 0 : value > 0;
  const formatted = value > 0 ? `+${value}${suffix}` : `${value}${suffix}`;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-mono tabular-nums font-medium ${
        isPositive
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-rose-600 dark:text-rose-400'
      }`}
    >
      {isPositive ? (
        <ArrowUpRight className="h-3.5 w-3.5" />
      ) : (
        <ArrowDownRight className="h-3.5 w-3.5" />
      )}
      <span>{formatted}</span>
    </span>
  );
};

export const KpiStrip: React.FC<KpiStripProps> = ({ kpis, brandConfig }) => {
  return (
    <section
      aria-label="主要指標サマリー"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {/* KPI 1: Brand Mention Rate */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {brandConfig.brandName} ブランド言及率
          </span>
          <DeltaIndicator value={kpis.mentionDelta} suffix="%" />
        </div>
        <div className="text-3xl font-semibold tracking-tight font-mono tabular-nums text-[var(--text-primary)]">
          {kpis.ownMentionRate.toFixed(1)}%
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="font-mono tabular-nums">
            {kpis.ownMentionCount} / {kpis.measuredCount} クエリ
          </span>
          <span aria-hidden="true">·</span>
          <span>車種・表記ゆれ含む</span>
        </div>
      </div>

      {/* KPI 2: Official Domain Citation Rate */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {brandConfig.domain} 公式URL引用率
          </span>
          <DeltaIndicator value={kpis.citationDelta} suffix="%" />
        </div>
        <div className="text-3xl font-semibold tracking-tight font-mono tabular-nums text-[var(--accent-gold)]">
          {kpis.ownCitationRate.toFixed(1)}%
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="font-mono tabular-nums">
            {kpis.ownCitationCount} / {kpis.citationEligibleCount} クエリ
            {kpis.citationEligibleCount < kpis.measuredCount ? ' (検索対象)' : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {kpis.avgCitationRank !== null
              ? `平均引用順位 #${kpis.avgCitationRank.toFixed(1)}`
              : '引用データなし'}
          </span>
        </div>
      </div>

      {/* KPI 3: Share of Voice Rank */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Share of Voice 順位
          </span>
          <DeltaIndicator value={kpis.sovRankDelta} suffix="位" />
        </div>
        <div className="flex items-baseline gap-2.5">
          <span className="text-3xl font-semibold tracking-tight font-mono tabular-nums text-[var(--text-primary)]">
            #{kpis.ownSovRank}
          </span>
          <span className="text-sm font-mono tabular-nums text-[var(--text-secondary)]">
            / {kpis.totalTrackedBrands}社中
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="font-mono tabular-nums">
            露出シェア {kpis.ownSovShare.toFixed(1)}%
          </span>
          <span aria-hidden="true">·</span>
          <span>言及＋引用加重</span>
        </div>
      </div>

      {/* KPI 4: Positive Sentiment Rate */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            ポジティブ推奨率
          </span>
          <DeltaIndicator value={kpis.positiveDelta} suffix="%" />
        </div>
        <div className="text-3xl font-semibold tracking-tight font-mono tabular-nums text-[var(--text-primary)]">
          {kpis.ownPositiveRate.toFixed(1)}%
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="font-mono tabular-nums">
            ポジティブ {kpis.positiveCount}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            中立 {kpis.neutralCount}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            否定 {kpis.negativeCount}
          </span>
        </div>
      </div>
    </section>
  );
};
