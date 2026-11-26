import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  Link2,
  Loader2,
  Play,
  RefreshCw,
  Search,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import {
  BrandConfig,
  MeasurementRecord,
  QueryActionProposal,
  TargetQuery,
} from '../types/geo';
import { formatDateTimeJa } from '../utils/analytics';
import { extractQuerySpecificIssue } from '../utils/issueExtractor';

interface QueryDetailDrawerProps {
  query: TargetQuery | null;
  recordsForQuery: MeasurementRecord[];
  brandConfig: BrandConfig;
  isMeasuringThis: boolean;
  proposal?: QueryActionProposal;
  isProposing: boolean;
  proposalError: string | null;
  onGenerateProposal: (query: TargetQuery, record: MeasurementRecord) => void;
  onClose: () => void;
  onMeasureSingle: (query: TargetQuery) => void;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(text: string, keywords: string[]): React.ReactNode {
  const validKeywords = keywords
    .map((k) => k.trim())
    .filter((k) => k.length >= 2)
    .sort((a, b) => b.length - a.length);

  if (validKeywords.length === 0) return text;

  const pattern = validKeywords.map(escapeRegExp).join('|');
  const regex = new RegExp(`(${pattern})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, i) => {
    const isMatch = validKeywords.some(
      (kw) => kw.toLowerCase() === part.toLowerCase()
    );
    if (isMatch) {
      return (
        <mark
          key={i}
          className="bg-[#C5A572]/22 text-[var(--accent-gold)] font-semibold px-1 rounded-xs"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function renderFormattedAnswer(answerText: string, keywords: string[]): React.ReactNode {
  const lines = answerText.split('\n');
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-[var(--text-primary)]">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h4
              key={idx}
              className="text-sm font-semibold text-[var(--text-primary)] pt-2"
            >
              {renderHighlightedText(trimmed.replace(/^###\s+/, ''), keywords)}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3
              key={idx}
              className="text-base font-semibold text-[var(--text-primary)] pt-2"
            >
              {renderHighlightedText(trimmed.replace(/^##\s+/, ''), keywords)}
            </h3>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const clean = trimmed.replace(/^[-*]\s+/, '').replace(/\*\*/g, '');
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--accent-gold)] shrink-0" />
              <p className="text-[var(--text-secondary)]">
                {renderHighlightedText(clean, keywords)}
              </p>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const clean = trimmed.replace(/\*\*/g, '');
          return (
            <p key={idx} className="pl-1 text-[var(--text-secondary)]">
              {renderHighlightedText(clean, keywords)}
            </p>
          );
        }
        return (
          <p key={idx} className="text-[var(--text-secondary)]">
            {renderHighlightedText(trimmed.replace(/\*\*/g, ''), keywords)}
          </p>
        );
      })}
    </div>
  );
}

export const QueryDetailDrawer: React.FC<QueryDetailDrawerProps> = ({
  query,
  recordsForQuery,
  brandConfig,
  isMeasuringThis,
  proposal,
  isProposing,
  proposalError,
  onGenerateProposal,
  onClose,
  onMeasureSingle,
}) => {
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const autoRequestedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (recordsForQuery.length > 0) {
      setSelectedRecordId(recordsForQuery[0].id);
    } else {
      setSelectedRecordId(null);
    }
  }, [query?.id, recordsForQuery]);

  useEffect(() => {
    if (!query) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [query, onClose]);

  const activeRecord =
    recordsForQuery.find((r) => r.id === selectedRecordId) ||
    recordsForQuery[0] ||
    null;

  useEffect(() => {
    if (!query || !activeRecord || isProposing) return;
    const key = `${query.id}:${activeRecord.id}`;
    const hasFreshProposal = proposal && proposal.recordId === activeRecord.id;
    if (!hasFreshProposal && !autoRequestedRef.current.has(key)) {
      autoRequestedRef.current.add(key);
      onGenerateProposal(query, activeRecord);
    }
  }, [query, activeRecord, proposal, isProposing, onGenerateProposal]);

  if (!query) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="クエリ計測詳細"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <div className="relative z-10 w-full max-w-2xl h-full bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              <span>{query.category}</span>
              {activeRecord && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatDateTimeJa(activeRecord.measuredAt)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      activeRecord.isSample
                        ? 'text-[var(--text-muted)]'
                        : 'text-emerald-600 dark:text-emerald-400 font-medium'
                    }
                  >
                    {activeRecord.isSample ? '初期サンプルデータ' : 'Gemini実測データ'}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-1 leading-snug">
              {query.query}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isMeasuringThis}
              onClick={() => onMeasureSingle(query)}
              className="h-8 px-3 rounded-lg bg-[#C5A572] text-[#090A0D] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#d2b587] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {isMeasuringThis ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3 w-3 fill-current" />
              )}
              <span>{isMeasuringThis ? '計測中...' : '最新計測を実行'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 rounded-lg border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              aria-label="閉じる"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!activeRecord ? (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-8 text-center space-y-3">
              <p className="text-sm text-[var(--text-secondary)]">
                このクエリはまだ計測されていません。
              </p>
              <button
                type="button"
                disabled={isMeasuringThis}
                onClick={() => onMeasureSingle(query)}
                className="px-4 py-2 rounded-lg bg-[#C5A572] text-[#090A0D] text-xs font-semibold hover:bg-[#d2b587] transition-colors"
              >
                今すぐGeminiで計測する
              </button>
            </div>
          ) : (
            <>
              {/* History Run Selector if >1 */}
              {recordsForQuery.length > 1 && (
                <div className="flex items-center justify-between gap-3 text-xs pb-3 border-b border-[var(--border-hairline)]">
                  <span className="text-[var(--text-muted)]">
                    過去の計測履歴 ({recordsForQuery.length}件)
                  </span>
                  <select
                    value={activeRecord.id}
                    onChange={(e) => setSelectedRecordId(e.target.value)}
                    className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-mono text-[var(--text-primary)]"
                  >
                    {recordsForQuery.map((rec, i) => (
                      <option key={rec.id} value={rec.id}>
                        {formatDateTimeJa(rec.measuredAt)}
                        {i === 0 ? ' (最新)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* 3-Column Judgment Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    ブランド言及
                  </span>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {activeRecord.ownMentioned ? '言及あり' : '未言及'}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {activeRecord.ownMatchedKeywords.length > 0
                      ? activeRecord.ownMatchedKeywords.join(', ')
                      : '検出キーワードなし'}
                  </p>
                </div>

                <div
                  className={`rounded-lg border p-3.5 space-y-1 ${
                    activeRecord.ownCited
                      ? 'border-[#C5A572]/50 bg-[#C5A572]/8'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
                  }`}
                >
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {brandConfig.domain} 引用
                  </span>
                  <div
                    className={`text-sm font-semibold font-mono tabular-nums ${
                      activeRecord.ownCited
                        ? 'text-[var(--accent-gold)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {activeRecord.searchGroundingUsed === false
                      ? '検索OFF (対象外)'
                      : activeRecord.ownCited
                        ? `公式引用あり (#${activeRecord.ownCitationRank ?? '-'})`
                        : '引用なし'}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] font-mono tabular-nums">
                    {activeRecord.searchGroundingUsed === false
                      ? '無料枠モード (言及・評価実測)'
                      : `総引用ソース ${activeRecord.citations.length}件`}
                  </p>
                </div>

                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    評価センチメント
                  </span>
                  <div className="flex items-center gap-1.5 text-sm font-semibold">
                    {activeRecord.sentiment === 'positive' && (
                      <>
                        <ThumbsUp className="h-3.5 w-3.5 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400">
                          ポジティブ
                        </span>
                      </>
                    )}
                    {activeRecord.sentiment === 'neutral' && (
                      <span className="text-[var(--text-primary)]">ニュートラル</span>
                    )}
                    {activeRecord.sentiment === 'negative' && (
                      <>
                        <ThumbsDown className="h-3.5 w-3.5 text-rose-500" />
                        <span className="text-rose-600 dark:text-rose-400">
                          ネガティブ
                        </span>
                      </>
                    )}
                    {activeRecord.sentiment === 'none' && (
                      <span className="text-[var(--text-muted)]">対象外</span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] font-mono tabular-nums">
                    {activeRecord.recommendationRank
                      ? `推奨登場順 #${activeRecord.recommendationRank}`
                      : '順位判定なし'}
                  </p>
                </div>
              </div>

              {/* Sentiment AI Rationale */}
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-1">
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  センチメント判定理由
                </span>
                <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                  {activeRecord.sentimentReason}
                </p>
              </div>

              {/* Query-Level Issue Diagnosis & Gemini Proposed Countermeasures */}
              <div className="rounded-lg border border-[#C5A572]/35 bg-[#C5A572]/6 p-4 space-y-3.5">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent-gold)]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>抽出された現在の課題</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                    {extractQuerySpecificIssue(query, activeRecord, brandConfig)}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <Lightbulb className="h-3.5 w-3.5 text-[var(--accent-gold)] shrink-0" />
                      <span className="font-semibold text-[var(--text-primary)]">
                        Gemini 提案対策案
                      </span>
                      {proposal && proposal.recordId === activeRecord.id && (
                        <>
                          <span className="text-[var(--text-muted)]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
                            {proposal.modelLabel} · {formatDateTimeJa(proposal.generatedAt)}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isProposing}
                      onClick={() => onGenerateProposal(query, activeRecord)}
                      className="h-7 px-2.5 rounded-md border border-[var(--accent-gold)]/50 bg-[var(--bg-surface)] text-[11px] font-medium text-[var(--accent-gold)] hover:bg-[#C5A572]/15 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      {isProposing ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                      <span>{isProposing ? '生成中...' : 'Geminiで再提案'}</span>
                    </button>
                  </div>

                  {isProposing && (!proposal || proposal.recordId !== activeRecord.id) ? (
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)] shrink-0" />
                      <span>
                        Gemini がこのクエリの競合状況と引用URLを分析し、具体的な対策案を作成しています...
                      </span>
                    </div>
                  ) : proposalError && (!proposal || proposal.recordId !== activeRecord.id) ? (
                    <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 flex items-center justify-between gap-3 text-xs text-rose-500 dark:text-rose-300">
                      <span>{proposalError}</span>
                      <button
                        type="button"
                        onClick={() => onGenerateProposal(query, activeRecord)}
                        className="h-7 px-2.5 rounded-md bg-[#C5A572] text-[#090A0D] text-[11px] font-semibold shrink-0"
                      >
                        再試行
                      </button>
                    </div>
                  ) : proposal && proposal.recordId === activeRecord.id ? (
                    <div className="space-y-2.5">
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {proposal.summary}
                      </p>

                      <div className="space-y-2">
                        {proposal.steps.map((step, idx) => (
                          <div
                            key={`${proposal.recordId}-step-${idx}`}
                            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span
                                className={`font-semibold ${
                                  step.priority === '高'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : step.priority === '中'
                                      ? 'text-[var(--accent-gold)]'
                                      : 'text-[var(--text-secondary)]'
                                }`}
                              >
                                優先度: {step.priority}
                              </span>
                              <span className="text-[var(--text-muted)]" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[var(--text-muted)]">
                                {step.targetArea}
                              </span>
                            </div>

                            <h4 className="text-xs font-semibold text-[var(--text-primary)]">
                              {idx + 1}. {step.title}
                            </h4>

                            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                              {step.detail}
                            </p>

                            <p className="text-[11px] text-[var(--accent-gold)]">
                              期待効果: {step.expectedEffect}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 flex items-center justify-between gap-3">
                      <span className="text-xs text-[var(--text-muted)]">
                        このクエリに対するGeminiの改善対策案を作成できます。
                      </span>
                      <button
                        type="button"
                        onClick={() => onGenerateProposal(query, activeRecord)}
                        className="h-7 px-3 rounded-md bg-[#C5A572] text-[#090A0D] text-[11px] font-semibold hover:bg-[#d2b587] shrink-0"
                      >
                        対策案を生成
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Grounding Citations List (lexus.jp highlighted in champagne gold) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                    <span>引用されたURL・情報ソース（Grounding Citations）</span>
                  </h3>
                  <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                    {activeRecord.citations.length}件
                  </span>
                </div>

                {activeRecord.citations.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-3 border border-[var(--border-hairline)] rounded-lg px-4 leading-relaxed">
                    {activeRecord.searchGroundingUsed === false
                      ? '無料枠対応モード（検索グラウンディングなし）で実測されたため、Web検索の出典URLは取得されていません。AI回答本文・ブランド言及・センチメント・推奨順位のみ実測しています。'
                      : 'グラウンディングURLは返却されませんでした。'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeRecord.citations.map((cite) => {
                      const comp = cite.matchedCompetitorId
                        ? brandConfig.competitors.find(
                            (c) => c.id === cite.matchedCompetitorId
                          )
                        : null;

                      return (
                        <a
                          key={`${cite.rank}-${cite.url}`}
                          href={cite.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`block rounded-lg border p-3 transition-colors ${
                            cite.isOwnDomain
                              ? 'border-[#C5A572] bg-[#C5A572]/12 hover:bg-[#C5A572]/18'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]/60'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 text-xs">
                                <span
                                  className={`font-mono tabular-nums font-semibold ${
                                    cite.isOwnDomain
                                      ? 'text-[var(--accent-gold)]'
                                      : 'text-[var(--text-muted)]'
                                  }`}
                                >
                                  #{cite.rank}
                                </span>
                                <span className="font-medium text-[var(--text-primary)] truncate">
                                  {cite.title}
                                </span>
                                {cite.isOwnDomain && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-gold)] shrink-0">
                                    <CheckCircle2 className="h-3 w-3" />
                                    <span>公式URL引用</span>
                                  </span>
                                )}
                                {comp && (
                                  <span className="text-[11px] text-[var(--text-secondary)] shrink-0">
                                    · 競合公式 ({comp.name})
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                                {cite.domain} — {cite.url}
                              </p>
                            </div>
                            <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                          </div>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Search Queries Executed by Grounding */}
              {activeRecord.searchQueries.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-[var(--text-muted)] flex items-center gap-1.5">
                    <Search className="h-3 w-3" />
                    <span>Google検索グラウンディング実行クエリ</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[var(--text-secondary)]">
                    {activeRecord.searchQueries.map((sq, idx) => (
                      <React.Fragment key={idx}>
                        {idx > 0 && <span className="text-[var(--text-muted)]">·</span>}
                        <span>“{sq}”</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {/* Full AI Response Text */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    AI生成回答の全文
                  </h3>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {activeRecord.engineLabel} · {activeRecord.isSample ? 'サンプル' : '実測'}
                  </span>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
                  {renderFormattedAnswer(activeRecord.answerText, [
                    brandConfig.brandName,
                    ...brandConfig.keywords,
                  ])}
                </div>
              </div>

              {/* Competitor Breakdown for this Query */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                  同クエリにおける競合ブランドの露出状況
                </h3>
                <div className="rounded-lg border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                  {activeRecord.competitors.map((comp) => (
                    <div
                      key={comp.competitorId}
                      className="px-4 py-2.5 flex items-center justify-between text-xs gap-4"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        {comp.competitorName}
                      </span>
                      <div className="flex items-center gap-4 text-[11px] font-mono tabular-nums">
                        <span
                          className={
                            comp.mentioned
                              ? 'text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)]'
                          }
                        >
                          {comp.mentioned ? '言及あり' : '未言及'}
                        </span>
                        <span
                          className={
                            comp.cited
                              ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                              : 'text-[var(--text-muted)]'
                          }
                        >
                          {comp.cited
                            ? `URL引用 #${comp.citationRank ?? '-'}`
                            : 'URL引用なし'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
