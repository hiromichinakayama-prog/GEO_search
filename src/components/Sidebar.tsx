import React from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  LayoutDashboard,
  ListChecks,
  Loader2,
  Lock,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AppView, BrandConfig } from '../types/geo';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  brandConfig: BrandConfig;
  queryCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onResetDemo: () => void;
  onLockScreen: () => void;
  onDownloadSourceZip: () => void;
  isDownloadingSource: boolean;
}

interface MetricGlossaryItem {
  id: string;
  term: string;
  enTerm: string;
  reason: string;
  purpose: string;
}

const GEO_GLOSSARY: MetricGlossaryItem[] = [
  {
    id: 'mention',
    term: '言及率',
    enTerm: 'Mention Rate',
    reason:
      '生成AIはリンク一覧の前に回答本文でブランドや車種を推奨するため、本文内での登場有無が認知の出発点になります。',
    purpose:
      '検討段階のユーザーのAI回答（第一想起群）に自社と主要車種が含まれているかを把握します。',
  },
  {
    id: 'citation',
    term: 'URL引用率',
    enTerm: 'Citation Rate',
    reason:
      '外部記事経由ではなく公式ドメインが出典として選ばれているかは、AIからの一次情報としての信頼度の指標です。',
    purpose:
      '正確な公式スペックの伝達と、出典リンク経由のサイト送客（トラフィック獲得）を最大化します。',
  },
  {
    id: 'sov',
    term: '露出シェア',
    enTerm: 'Share of Voice',
    reason:
      '言及数に加え公式URL引用を1.5倍で加重評価し、競合ブランド群に対する相対的な露出占有率を算出しています。',
    purpose:
      '市場全体のAI回答の中で、競合に対しどれだけ検索上の主導権を握れているかを定点比較します。',
  },
  {
    id: 'sentiment',
    term: 'センチメント',
    enTerm: 'Sentiment',
    reason:
      '単なる車種列挙（中立）か、強みを挙げた明確な推奨（ポジティブ）かによってユーザーの購買意向は大きく変わります。',
    purpose:
      '静粛性やリセール等の強みが好意的に語られているか監視し、課題領域を早期特定します。',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  brandConfig,
  queryCount,
  isOpenMobile,
  onCloseMobile,
  onResetDemo,
  onLockScreen,
  onDownloadSourceZip,
  isDownloadingSource,
}) => {
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [isGlossaryOpen, setIsGlossaryOpen] = React.useState(true);

  const navItems: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'dashboard', label: 'ダッシュボード', icon: LayoutDashboard },
    { id: 'queries', label: 'クエリ管理', icon: ListChecks, count: queryCount },
    { id: 'competitors', label: '競合比較分析', icon: BarChart3 },
    { id: 'settings', label: 'ブランド設定', icon: SlidersHorizontal },
  ];

  const handleNav = (id: AppView) => {
    onSelectView(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)] border-r border-[var(--border-hairline)]">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between px-5 border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M4 17L10.5 6.5C11.1 5.6 12.4 5.6 13 6.5L19.5 17" />
              <path d="M7.5 17H20" />
            </svg>
          </div>
          <span className="text-sm font-semibold tracking-wide text-[var(--text-primary)] whitespace-nowrap truncate">
            {brandConfig.brandName} GEO
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          aria-label="メニューを閉じる"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="p-3 space-y-1 shrink-0" aria-label="メインナビゲーション">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Scrollable GEO Terminology & Metric Rationale Section */}
      <div className="flex-1 min-h-0 overflow-y-auto border-t border-[var(--border-hairline)] px-4 py-3.5 space-y-3">
        <button
          type="button"
          onClick={() => setIsGlossaryOpen((prev) => !prev)}
          className="w-full flex items-center justify-between text-left text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-gold)] transition-colors"
          aria-expanded={isGlossaryOpen}
        >
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-[var(--accent-gold)] shrink-0" />
            <span>GEO指標・用語ガイド</span>
          </span>
          {isGlossaryOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          )}
        </button>

        {isGlossaryOpen && (
          <div className="space-y-3 pb-1">
            {GEO_GLOSSARY.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/65 p-3 space-y-1.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {item.term}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">
                    {item.enTerm}
                  </span>
                </div>

                <div className="space-y-1 text-[11px] leading-relaxed">
                  <p className="text-[var(--text-secondary)]">
                    <span className="text-[var(--accent-gold)] font-medium">
                      理由：
                    </span>
                    {item.reason}
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    <span className="text-[var(--text-primary)] font-medium">
                      目的：
                    </span>
                    {item.purpose}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Project Summary & Reset */}
      <div className="p-4 shrink-0 border-t border-[var(--border-hairline)] space-y-3">
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span>対象ドメイン</span>
            <span className="font-mono text-[var(--text-primary)] truncate max-w-[140px]">
              {brandConfig.domain}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span>比較競合ブランド</span>
            <span className="font-mono tabular-nums text-[var(--text-primary)]">
              {brandConfig.competitors.length}社
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={onDownloadSourceZip}
            disabled={isDownloadingSource}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            {isDownloadingSource ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-gold)]" />
                <span>ZIPを作成中...</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                <span>ソースコード (ZIP) 保存</span>
              </>
            )}
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>初期プリセットに戻す</span>
            </button>
          ) : (
          <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] space-y-2">
            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              設定と履歴を初期値にリセットしますか？
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setConfirmReset(false);
                }}
                className="flex-1 px-2.5 py-1.5 rounded text-xs font-medium bg-[#C5A572] text-[#090A0D] hover:opacity-90 transition-opacity"
              >
                実行
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 px-2.5 py-1.5 rounded text-xs font-medium border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                キャンセル
              </button>
            </div>
          </div>
        )}

          <button
            type="button"
            onClick={onLockScreen}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>画面をロック（ログアウト）</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[276px] shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Overlay Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[284px] max-w-[85vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
