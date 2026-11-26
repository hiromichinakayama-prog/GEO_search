import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Info,
  Lightbulb,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  GeoIssue,
  IssueSeverity,
  OverallActionPlan,
  TargetQuery,
} from '../types/geo';
import { formatDateTimeJa } from '../utils/analytics';

interface CurrentIssuesPanelProps {
  autoIssues: GeoIssue[];
  aiIssues: GeoIssue[];
  overallPlan: OverallActionPlan;
  isAnalyzingAi: boolean;
  isProposingOverall: boolean;
  overallPlanError: string | null;
  onRunAiAnalysis: () => void;
  onClearAiIssues: () => void;
  onGenerateOverallPlan: () => void;
  onOpenQueryById: (queryId: string) => void;
  queries: TargetQuery[];
}

const SEVERITY_META: Record<
  IssueSeverity,
  {
    label: string;
    className: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  high: {
    label: '優先度: 高',
    className: 'text-rose-600 dark:text-rose-400',
    icon: AlertCircle,
  },
  medium: {
    label: '優先度: 中',
    className: 'text-amber-600 dark:text-amber-400',
    icon: AlertTriangle,
  },
  low: {
    label: '優先度: 低',
    className: 'text-[var(--text-secondary)]',
    icon: Info,
  },
};

export const CurrentIssuesPanel: React.FC<CurrentIssuesPanelProps> = ({
  autoIssues,
  aiIssues,
  overallPlan,
  isAnalyzingAi,
  isProposingOverall,
  overallPlanError,
  onRunAiAnalysis,
  onClearAiIssues,
  onGenerateOverallPlan,
  onOpenQueryById,
  queries,
}) => {
  const activeIssues = aiIssues.length > 0 ? aiIssues : autoIssues;
  const isAiMode = aiIssues.length > 0;

  return (
    <section
      aria-label="現在のGEO課題とGemini提案対策案"
      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
    >
      {/* Panel Header */}
      <div className="p-5 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              現在のGEO課題・Gemini提案対策案
            </h2>
            <span className="text-[11px] text-[var(--text-muted)]">
              · {isAiMode ? 'Gemini AI課題抽出' : '計測データ自動抽出'}（{activeIssues.length}件）
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            最新の言及率・公式URL引用率・競合比較から抽出した優先課題と、Geminiが提案する改善アクション
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isAiMode && (
            <button
              type="button"
              onClick={onClearAiIssues}
              className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              自動抽出に戻す
            </button>
          )}
          <button
            type="button"
            disabled={isAnalyzingAi}
            onClick={onRunAiAnalysis}
            className="h-8 px-3.5 rounded-lg border border-[var(--accent-gold)]/50 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] text-xs font-semibold hover:bg-[#C5A572]/20 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {isAnalyzingAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>{isAnalyzingAi ? '課題抽出中...' : 'AIで課題を再抽出'}</span>
          </button>
        </div>
      </div>

      {/* Content Grid: Extracted Issues (Left 7 cols) + Gemini Proposed Countermeasures (Right 5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-[var(--border-hairline)]">
        {/* Extracted Issues List */}
        <div className="xl:col-span-7 divide-y divide-[var(--border-hairline)]">
          {activeIssues.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              現在、緊急度の高いGEO課題は検出されていません。
            </div>
          ) : (
            activeIssues.map((issue) => {
              const sev = SEVERITY_META[issue.severity];
              const SevIcon = sev.icon;
              const linkedQueryExists =
                issue.relatedQueryId &&
                queries.some((q) => q.id === issue.relatedQueryId);

              return (
                <div key={issue.id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${sev.className}`}
                      >
                        <SevIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>{sev.label}</span>
                      </span>
                      <span className="text-[var(--text-muted)]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[var(--text-secondary)] font-medium">
                        {issue.category}
                      </span>
                    </div>

                    {linkedQueryExists && issue.relatedQueryId && (
                      <button
                        type="button"
                        onClick={() => onOpenQueryById(issue.relatedQueryId!)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-gold)] hover:underline whitespace-nowrap"
                      >
                        <span>該当クエリを確認</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                    {issue.title}
                  </h3>

                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {issue.comment}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Gemini Proposed Overall Countermeasures */}
        <div className="xl:col-span-5 p-5 flex flex-col gap-4 bg-[var(--bg-canvas)]/45">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                <Lightbulb className="h-3.5 w-3.5 text-[var(--accent-gold)] shrink-0" />
                <span>Gemini 提案対策案（全体ロードマップ）</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
                <span>{overallPlan.modelLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{formatDateTimeJa(overallPlan.generatedAt)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={isProposingOverall}
              onClick={onGenerateOverallPlan}
              className="h-8 px-3 rounded-lg bg-[#C5A572] text-[#090A0D] text-xs font-semibold hover:bg-[#d2b587] disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {isProposingOverall ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{isProposingOverall ? '対策案を作成中...' : 'Geminiで対策案を更新'}</span>
            </button>
          </div>

          {overallPlanError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-500 dark:text-rose-300">
              {overallPlanError}
            </div>
          )}

          {isProposingOverall ? (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)] shrink-0" />
              <span>
                全{queries.length}クエリの最新KPIとカテゴリ別弱点を分析し、Geminiが優先対策案を生成しています...
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[var(--text-secondary)] rounded-lg border border-[#C5A572]/30 bg-[#C5A572]/8 p-3.5">
                {overallPlan.strategySummary}
              </p>

              <div className="space-y-2.5">
                {overallPlan.actions.map((action, idx) => (
                  <div
                    key={`overall-action-${idx}`}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`font-semibold ${
                          action.priority === '高'
                            ? 'text-rose-600 dark:text-rose-400'
                            : action.priority === '中'
                              ? 'text-[var(--accent-gold)]'
                              : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        優先度: {action.priority}
                      </span>
                      <span className="text-[var(--text-muted)]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {action.targetArea}
                      </span>
                    </div>

                    <h3 className="text-xs font-semibold text-[var(--text-primary)] leading-snug">
                      {idx + 1}. {action.title}
                    </h3>

                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {action.detail}
                    </p>

                    <p className="text-[11px] text-[var(--accent-gold)]">
                      期待効果: {action.expectedEffect}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
