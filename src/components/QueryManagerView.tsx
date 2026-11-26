import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Loader2,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { BrandConfig, MeasurementRecord, TargetQuery } from '../types/geo';
import { formatDateTimeJa } from '../utils/analytics';
import {
  exportQueriesAndMeasurementsCsv,
  parseCsvToQueries,
} from '../utils/storage';

interface QueryManagerViewProps {
  queries: TargetQuery[];
  latestByQueryId: Record<string, MeasurementRecord>;
  brandConfig: BrandConfig;
  measuringQueryId: string | null;
  isBatchMeasuring: boolean;
  onAddQueries: (newQueries: Array<{ query: string; category: string }>) => number;
  onDeleteQuery: (id: string) => void;
  onMeasureSingle: (query: TargetQuery) => void;
  onMeasureUnmeasured: () => void;
  onMeasureFiltered?: (subset: TargetQuery[]) => void;
  onSelectRecord: (query: TargetQuery, record: MeasurementRecord | null) => void;
}

const CATEGORIES = [
  'SUV比較',
  'コンパクト・入門',
  'EV・電動化',
  'セダン・LM・クーペ',
  '競合指名比較',
  '購入・資産価値',
  '乗り心地・性能',
  'オーナー体験',
];

export const QueryManagerView: React.FC<QueryManagerViewProps> = ({
  queries,
  latestByQueryId,
  brandConfig,
  measuringQueryId,
  isBatchMeasuring,
  onAddQueries,
  onDeleteQuery,
  onMeasureSingle,
  onMeasureUnmeasured,
  onMeasureFiltered,
  onSelectRecord,
}) => {
  const [newQueryText, setNewQueryText] = useState('');
  const [newCategory, setNewCategory] = useState('SUV比較');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const availableCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const q of queries) {
      counts[q.category] = (counts[q.category] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [queries]);

  const unmeasuredCount = useMemo(
    () => queries.filter((q) => !latestByQueryId[q.id]).length,
    [queries, latestByQueryId]
  );

  const filteredQueries = useMemo(() => {
    const lower = searchTerm.trim().toLowerCase();
    return queries.filter((q) => {
      if (categoryFilter !== 'all' && q.category !== categoryFilter) return false;
      if (lower && !q.query.toLowerCase().includes(lower)) return false;
      return true;
    });
  }, [queries, categoryFilter, searchTerm]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newQueryText.trim();
    if (!trimmed) return;
    const added = onAddQueries([{ query: trimmed, category: newCategory }]);
    if (added > 0) {
      setNewQueryText('');
      setImportFeedback(`クエリを1件追加しました。`);
    } else {
      setImportFeedback(`同じクエリがすでに登録されています。`);
    }
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseCsvToQueries(text);
      if (parsed.length === 0) {
        setImportFeedback('CSVから有効なクエリ行を読み取れませんでした。');
      } else {
        const addedCount = onAddQueries(parsed);
        setImportFeedback(
          `${parsed.length}件中 ${addedCount}件の新規クエリをインポートしました。`
        );
      }
    } catch {
      setImportFeedback('CSVファイルの読み込みに失敗しました。');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExportCsv = () => {
    exportQueriesAndMeasurementsCsv(
      queries,
      latestByQueryId,
      brandConfig.brandName,
      brandConfig.domain
    );
  };

  return (
    <div className="space-y-6">
      {/* Add Query & CSV Tools Header */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              ターゲットクエリ（プロンプト）の登録・CSV管理
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              AI Overviewsや生成AIに投げかける検索質問文を管理します（1行目: query, 2行目: category のCSVインポート対応）
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {unmeasuredCount > 0 && (
              <button
                type="button"
                disabled={isBatchMeasuring}
                onClick={onMeasureUnmeasured}
                className="h-8 px-3 rounded-lg bg-[#C5A572] text-[#090A0D] text-xs font-semibold hover:bg-[#d2b587] disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>未計測のみ実行 ({unmeasuredCount}件)</span>
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>CSVインポート</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSVエクスポート</span>
            </button>
          </div>
        </div>

        {/* Add Form */}
        <form
          onSubmit={handleAddSubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <input
            type="text"
            value={newQueryText}
            onChange={(e) => setNewQueryText(e.target.value)}
            placeholder="例: レクサス LBX と ヤリスクロスの違いや高級感の比較を教えて"
            className="flex-1 h-10 px-3.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="h-10 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-10 px-4 rounded-lg bg-[#C5A572] text-[#090A0D] text-xs font-semibold hover:bg-[#d2b587] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>クエリを追加</span>
          </button>
        </form>

        {importFeedback && (
          <div className="flex items-center gap-2 text-xs text-[var(--accent-gold)]">
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>{importFeedback}</span>
          </div>
        )}
      </div>

      {/* Managed Query List */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="font-medium text-[var(--text-primary)]">
              登録済みターゲットクエリ
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {filteredQueries.length} / {queries.length}件
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              計測済 {queries.length - unmeasuredCount}件
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onMeasureFiltered &&
              filteredQueries.length > 0 &&
              filteredQueries.length < queries.length && (
                <button
                  type="button"
                  disabled={isBatchMeasuring || measuringQueryId !== null}
                  onClick={() => onMeasureFiltered(filteredQueries)}
                  className="h-8 px-3 rounded-lg border border-[var(--accent-gold)]/50 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] text-xs font-semibold hover:bg-[#C5A572]/20 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>表示中を実測 ({filteredQueries.length}件)</span>
                </button>
              )}

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="カテゴリ絞り込み"
              className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
            >
              <option value="all">全カテゴリ ({queries.length})</option>
              {availableCategories.map(([cat, count]) => (
                <option key={cat} value={cat}>
                  {cat} ({count})
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="キーワード絞り込み..."
                className="h-8 pl-8 pr-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)] w-44"
              />
            </div>
          </div>
        </div>

        {filteredQueries.length === 0 ? (
          <div className="p-10 text-center text-xs text-[var(--text-muted)]">
            該当するターゲットクエリがありません。
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {filteredQueries.map((q) => {
              const m = latestByQueryId[q.id] || null;
              const isThisMeasuring = measuringQueryId === q.id;
              return (
                <div
                  key={q.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg-subtle)]/40 transition-colors"
                >
                  <div
                    onClick={() => onSelectRecord(q, m)}
                    className="min-w-0 flex-1 cursor-pointer space-y-1"
                  >
                    <p className="text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-gold)] transition-colors">
                      {q.query}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span>{q.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {m ? `最終計測: ${formatDateTimeJa(m.measuredAt)}` : '未計測'}
                      </span>
                      {m && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              m.isSample
                                ? 'text-[var(--text-muted)]'
                                : 'text-emerald-600 dark:text-emerald-400 font-medium'
                            }
                          >
                            {m.isSample ? '初期サンプル' : 'Gemini実測'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              m.ownCited
                                ? 'text-[var(--accent-gold)] font-medium'
                                : 'text-[var(--text-secondary)]'
                            }
                          >
                            {m.searchGroundingUsed === false
                              ? m.ownMentioned
                                ? '言及あり（検索なし計測）'
                                : '未言及（検索なし計測）'
                              : m.ownCited
                                ? `${brandConfig.domain} 引用 #${m.ownCitationRank}`
                                : m.ownMentioned
                                  ? 'ブランド言及のみ'
                                  : '未言及'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBatchMeasuring || isThisMeasuring}
                      onClick={() => onMeasureSingle(q)}
                      className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-gold)]/60 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      {isThisMeasuring ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-gold)]" />
                      ) : (
                        <Play className="h-3 w-3" />
                      )}
                      <span>{isThisMeasuring ? '計測中' : '単体計測'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteQuery(q.id)}
                      className="h-8 w-8 rounded-lg border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 hover:border-rose-500/40 transition-colors"
                      aria-label="クエリを削除"
                      title="クエリを削除"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
