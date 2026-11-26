import React, { useMemo } from 'react';
import { ExternalLink } from 'lucide-react';
import { BrandConfig, MeasurementRecord, TargetQuery } from '../types/geo';
import { DashboardKpis } from '../utils/analytics';
import { CompetitorBarChart } from './CompetitorBarChart';

interface CompetitorAnalysisViewProps {
  queries: TargetQuery[];
  latestByQueryId: Record<string, MeasurementRecord>;
  brandConfig: BrandConfig;
  kpis: DashboardKpis;
  onSelectRecord: (query: TargetQuery, record: MeasurementRecord | null) => void;
}

export const CompetitorAnalysisView: React.FC<CompetitorAnalysisViewProps> = ({
  queries,
  latestByQueryId,
  brandConfig,
  kpis,
  onSelectRecord,
}) => {
  const domainSummary = useMemo(() => {
    const counts: Record<
      string,
      { domain: string; count: number; isOwn: boolean; competitorName: string | null }
    > = {};

    for (const q of queries) {
      const m = latestByQueryId[q.id];
      if (!m) continue;
      for (const cite of m.citations) {
        const key = cite.domain || 'unknown';
        if (!counts[key]) {
          const comp = cite.matchedCompetitorId
            ? brandConfig.competitors.find((c) => c.id === cite.matchedCompetitorId)?.name ||
              null
            : null;
          counts[key] = {
            domain: key,
            count: 0,
            isOwn: cite.isOwnDomain,
            competitorName: comp,
          };
        }
        counts[key].count += 1;
      }
    }

    return Object.values(counts).sort((a, b) => b.count - a.count);
  }, [queries, latestByQueryId, brandConfig]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CompetitorBarChart kpis={kpis} brandConfig={brandConfig} />

        {/* Top Cited Domains Card */}
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              AI回答の引用元ドメインランキング
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              全ターゲットクエリの最新回答で参照されたドメインの出現頻度
            </p>
          </div>

          {domainSummary.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">
              引用ドメインデータがまだありません。
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {domainSummary.slice(0, 6).map((item, idx) => (
                <div
                  key={item.domain}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono tabular-nums text-[var(--text-muted)] w-5">
                      #{idx + 1}
                    </span>
                    <span
                      className={`font-mono truncate ${
                        item.isOwn
                          ? 'font-semibold text-[var(--accent-gold)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {item.domain}
                    </span>
                    {item.isOwn && (
                      <span className="text-[11px] text-[var(--accent-gold)] font-medium shrink-0">
                        自社公式
                      </span>
                    )}
                    {item.competitorName && (
                      <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                        {item.competitorName}
                      </span>
                    )}
                  </div>
                  <span className="font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
                    {item.count}回引用
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>公式ドメイン引用の獲得状況</span>
            <span className="inline-flex items-center gap-1 font-mono">
              <ExternalLink className="h-3 w-3" />
              <span>{brandConfig.domain}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Brand-by-Query Presence Matrix */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="p-5 border-b border-[var(--border-hairline)]">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            クエリ別 ブランド露出マトリクス
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            各クエリにおける自社および競合の「引用順位 / 言及有無」一覧
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 text-[11px] font-medium text-[var(--text-muted)]">
                <th className="py-3 pl-5 pr-3">クエリ</th>
                <th className="py-3 px-3 text-[var(--accent-gold)] font-semibold whitespace-nowrap">
                  {brandConfig.brandName}
                </th>
                {brandConfig.competitors.map((comp) => (
                  <th key={comp.id} className="py-3 px-3 whitespace-nowrap">
                    {comp.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {queries.map((q) => {
                const m = latestByQueryId[q.id] || null;
                return (
                  <tr
                    key={q.id}
                    onClick={() => onSelectRecord(q, m)}
                    className="cursor-pointer hover:bg-[var(--bg-subtle)]/50 transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3 font-medium text-[var(--text-primary)] max-w-[300px]">
                      <span className="line-clamp-1">{q.query}</span>
                    </td>
                    <td className="py-3.5 px-3 font-mono tabular-nums whitespace-nowrap">
                      {!m ? (
                        <span className="text-[var(--text-muted)]">—</span>
                      ) : m.ownCited ? (
                        <span className="font-semibold text-[var(--accent-gold)]">
                          引用 #{m.ownCitationRank}
                        </span>
                      ) : m.ownMentioned ? (
                        <span className="text-[var(--text-primary)]">言及あり</span>
                      ) : (
                        <span className="text-[var(--text-muted)]">未言及</span>
                      )}
                    </td>
                    {brandConfig.competitors.map((comp) => {
                      const presence = m?.competitors.find(
                        (c) => c.competitorId === comp.id
                      );
                      return (
                        <td
                          key={comp.id}
                          className="py-3.5 px-3 font-mono tabular-nums whitespace-nowrap"
                        >
                          {!presence ? (
                            <span className="text-[var(--text-muted)]">—</span>
                          ) : presence.cited ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                              引用 #{presence.citationRank}
                            </span>
                          ) : presence.mentioned ? (
                            <span className="text-[var(--text-secondary)]">
                              言及あり
                            </span>
                          ) : (
                            <span className="text-[var(--text-muted)]">未言及</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
