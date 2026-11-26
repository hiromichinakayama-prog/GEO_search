import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Link2,
  Loader2,
  Minus,
  Play,
  Search,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { BrandConfig, MeasurementRecord, SentimentType, TargetQuery } from '../types/geo';
import { formatDateTimeJa } from '../utils/analytics';

interface QueryTableProps {
  queries: TargetQuery[];
  latestByQueryId: Record<string, MeasurementRecord>;
  brandConfig: BrandConfig;
  measuringQueryId: string | null;
  isBatchMeasuring: boolean;
  onSelectRecord: (query: TargetQuery, record: MeasurementRecord | null) => void;
  onMeasureSingle: (query: TargetQuery) => void;
  onMeasureFiltered?: (subset: TargetQuery[]) => void;
  onNavigateToQueries?: () => void;
}

type StatusFilter = 'all' | 'cited' | 'mentioned_only' | 'not_mentioned' | 'unmeasured';

const SENTIMENT_META: Record<
  SentimentType,
  { label: string; className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  positive: {
    label: 'ポジティブ',
    className: 'text-emerald-600 dark:text-emerald-400',
    icon: ThumbsUp,
  },
  neutral: {
    label: 'ニュートラル',
    className: 'text-[var(--text-secondary)]',
    icon: Minus,
  },
  negative: {
    label: 'ネガティブ',
    className: 'text-rose-600 dark:text-rose-400',
    icon: ThumbsDown,
  },
  none: {
    label: '対象外',
    className: 'text-[var(--text-muted)]',
    icon: Minus,
  },
};

export const QueryTable: React.FC<QueryTableProps> = ({
  queries,
  latestByQueryId,
  brandConfig,
  measuringQueryId,
  isBatchMeasuring,
  onSelectRecord,
  onMeasureSingle,
  onMeasureFiltered,
  onNavigateToQueries,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categories = useMemo(
    () => Array.from(new Set(queries.map((q) => q.category))).sort(),
    [queries]
  );

  const filteredQueries = useMemo(() => {
    const qLower = searchTerm.trim().toLowerCase();
    return queries.filter((q) => {
      const m = latestByQueryId[q.id];
      if (categoryFilter !== 'all' && q.category !== categoryFilter) {
        return false;
      }
      if (qLower && !q.query.toLowerCase().includes(qLower) && !q.category.toLowerCase().includes(qLower)) {
        return false;
      }
      if (filter === 'cited') return Boolean(m?.ownCited);
      if (filter === 'mentioned_only')
        return Boolean(m?.searchGroundingUsed !== false && m?.ownMentioned && !m?.ownCited);
      if (filter === 'not_mentioned') return Boolean(m && !m.ownMentioned);
      if (filter === 'unmeasured') return !m;
      return true;
    });
  }, [queries, latestByQueryId, searchTerm, filter, categoryFilter]);

  return (
    <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
      {/* Table Toolbar */}
      <div className="p-5 border-b border-[var(--border-hairline)] flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            クエリ別 AI引用・言及詳細（{filteredQueries.length} / {queries.length}件）
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            行をクリックするとAI回答の全文と引用URLリストを確認できます
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="カテゴリで絞り込み"
            className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
          >
            <option value="all">全カテゴリ</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Search Input */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="クエリを検索..."
              className="h-8 pl-8 pr-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)] w-44 sm:w-52"
            />
          </div>

          {/* Filter Tabs */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
            role="tablist"
            aria-label="ステータスフィルタ"
          >
            {(
              [
                ['all', 'すべて'],
                ['cited', 'URL引用あり'],
                ['mentioned_only', '言及のみ'],
                ['not_mentioned', '未言及'],
                ['unmeasured', '未計測'],
              ] as Array<[StatusFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === key
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {onMeasureFiltered &&
            filteredQueries.length > 0 &&
            filteredQueries.length < queries.length && (
              <button
                type="button"
                disabled={isBatchMeasuring || measuringQueryId !== null}
                onClick={() => onMeasureFiltered(filteredQueries)}
                className="h-8 px-3 rounded-lg border border-[var(--accent-gold)]/50 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] text-xs font-semibold hover:bg-[#C5A572]/20 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                title="現在絞り込まれているクエリのみGeminiで一括実測します"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>表示中を実測 ({filteredQueries.length}件)</span>
              </button>
            )}
        </div>
      </div>

      {/* Data Table */}
      {queries.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">
            計測対象のターゲットクエリが登録されていません。
          </p>
          {onNavigateToQueries && (
            <button
              type="button"
              onClick={onNavigateToQueries}
              className="px-4 py-2 rounded-lg bg-[#C5A572] text-[#090A0D] text-xs font-semibold hover:bg-[#d2b587] transition-colors"
            >
              クエリを追加する
            </button>
          )}
        </div>
      ) : filteredQueries.length === 0 ? (
        <div className="p-10 text-center text-xs text-[var(--text-muted)]">
          条件に一致するクエリが見つかりませんでした。
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 text-[11px] font-medium text-[var(--text-muted)]">
                <th className="py-3 pl-5 pr-3 whitespace-nowrap">ターゲットクエリ</th>
                <th className="py-3 px-3 whitespace-nowrap">最終計測日</th>
                <th className="py-3 px-3 whitespace-nowrap">
                  {brandConfig.brandName}言及
                </th>
                <th className="py-3 px-3 whitespace-nowrap">
                  {brandConfig.domain}引用
                </th>
                <th className="py-3 px-3 whitespace-nowrap">センチメント</th>
                <th className="py-3 px-3 whitespace-nowrap">同時言及された競合</th>
                <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">計測</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
              {filteredQueries.map((q) => {
                const m = latestByQueryId[q.id] || null;
                const isThisMeasuring = measuringQueryId === q.id;
                const sentimentMeta = m ? SENTIMENT_META[m.sentiment] : null;
                const SentimentIcon = sentimentMeta?.icon;
                const mentionedCompetitors = m
                  ? m.competitors.filter((c) => c.mentioned)
                  : [];

                return (
                  <tr
                    key={q.id}
                    onClick={() => onSelectRecord(q, m)}
                    className="group cursor-pointer hover:bg-[var(--bg-subtle)]/55 transition-colors"
                  >
                    {/* Query */}
                    <td className="py-3.5 pl-5 pr-3 max-w-[340px]">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors line-clamp-2">
                            {q.query}
                          </p>
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                            <span>{q.category}</span>
                            {m && m.ownMatchedKeywords.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">
                                  検出: {m.ownMatchedKeywords.join(', ')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Last Measured Date */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {m ? (
                        <div className="space-y-0.5">
                          <div className="font-mono tabular-nums text-[11px] text-[var(--text-secondary)]">
                            {formatDateTimeJa(m.measuredAt)}
                          </div>
                          <div
                            className={`text-[10px] ${
                              m.isSample
                                ? 'text-[var(--text-muted)]'
                                : 'text-emerald-600 dark:text-emerald-400 font-medium'
                            }`}
                          >
                            {m.isSample ? '初期サンプル' : 'Gemini実測'}
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          未計測
                        </span>
                      )}
                    </td>

                    {/* Own Mention */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {!m ? (
                        <span className="text-[var(--text-muted)]">—</span>
                      ) : m.ownMentioned ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          <span>言及あり</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          <span>未言及</span>
                        </span>
                      )}
                    </td>

                    {/* Official Domain Citation */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {!m ? (
                        <span className="text-[var(--text-muted)]">—</span>
                      ) : m.searchGroundingUsed === false ? (
                        <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                          <Minus className="h-3.5 w-3.5" />
                          <span>検索OFF (対象外)</span>
                        </span>
                      ) : m.ownCited ? (
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-semibold text-[var(--accent-gold)]">
                          <Link2 className="h-3.5 w-3.5" />
                          <span>
                            引用あり
                            {m.ownCitationRank ? ` #${m.ownCitationRank}` : ''}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                          <Minus className="h-3.5 w-3.5" />
                          <span>引用なし</span>
                        </span>
                      )}
                    </td>

                    {/* Sentiment */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {sentimentMeta && SentimentIcon ? (
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${sentimentMeta.className}`}
                        >
                          <SentimentIcon className="h-3.5 w-3.5" />
                          <span>{sentimentMeta.label}</span>
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">—</span>
                      )}
                    </td>

                    {/* Competitors Mentioned */}
                    <td className="py-3.5 px-3 max-w-[240px]">
                      {!m ? (
                        <span className="text-[var(--text-muted)]">—</span>
                      ) : mentionedCompetitors.length === 0 ? (
                        <span className="text-[var(--text-muted)]">競合言及なし</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                          {mentionedCompetitors.map((comp, idx) => (
                            <React.Fragment key={comp.competitorId}>
                              {idx > 0 && (
                                <span className="text-[var(--text-muted)]" aria-hidden="true">
                                  ·
                                </span>
                              )}
                              <span
                                className={
                                  comp.cited
                                    ? 'font-medium text-[var(--text-primary)]'
                                    : ''
                                }
                              >
                                {comp.competitorName}
                                {comp.cited && comp.citationRank
                                  ? ` (#${comp.citationRank})`
                                  : ''}
                              </span>
                            </React.Fragment>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* Row Actions */}
                    <td
                      className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBatchMeasuring || isThisMeasuring}
                          onClick={() => onMeasureSingle(q)}
                          className="h-7 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-gold)]/60 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors"
                          title="このクエリのみ再計測"
                        >
                          {isThisMeasuring ? (
                            <Loader2 className="h-3 w-3 animate-spin text-[var(--accent-gold)]" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                          <span>{isThisMeasuring ? '計測中' : '計測'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectRecord(q, m)}
                          className="h-7 w-7 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                          aria-label="詳細を開く"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
