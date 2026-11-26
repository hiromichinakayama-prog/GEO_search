import React from 'react';
import { Loader2, Menu, Moon, Play, Square, Sun } from 'lucide-react';
import { AppView } from '../types/geo';

interface TopBarProps {
  activeView: AppView;
  brandName: string;
  isMeasuring: boolean;
  isBatchMeasuring: boolean;
  progressCurrent: number;
  progressTotal: number;
  currentQueryLabel: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onRunAllMeasurements: () => void;
  onStopMeasurement: () => void;
  onOpenMobileMenu: () => void;
}

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: 'ダッシュボード',
  queries: 'ターゲットクエリ管理',
  competitors: '競合ブランド比較',
  settings: 'プロジェクト・ブランド設定',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  brandName,
  isMeasuring,
  isBatchMeasuring,
  progressCurrent,
  progressTotal,
  currentQueryLabel,
  theme,
  onToggleTheme,
  onRunAllMeasurements,
  onStopMeasurement,
  onOpenMobileMenu,
}) => {
  const progressPercent =
    progressTotal > 0 ? Math.round((progressCurrent / progressTotal) * 100) : 0;

  return (
    <header className="sticky top-0 z-30 h-16 bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-hairline)] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Zone 1: Mobile toggle + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          aria-label="ナビゲーションを開く"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[var(--text-muted)] whitespace-nowrap hidden sm:inline">
            {brandName} GEO Tracker
          </span>
          <span className="text-[var(--text-muted)] hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-[var(--text-primary)] truncate">
            {VIEW_TITLES[activeView]}
          </h1>
        </div>
      </div>

      {/* Zone 2: Live Progress Indicator (only visible while measuring) */}
      {isMeasuring && (
        <div className="hidden md:flex items-center gap-3 flex-1 max-w-md px-4">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)] shrink-0" />
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)] truncate">
                計測中: {currentQueryLabel}
              </span>
              <span className="font-mono tabular-nums text-[var(--accent-gold)] ml-2 shrink-0">
                {progressCurrent}/{progressTotal}
              </span>
            </div>
            <div className="h-1 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-gold)] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Zone 3: Theme Toggle & Primary CTA */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          className="h-9 w-9 flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
          aria-label={theme === 'dark' ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
          title={theme === 'dark' ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {isBatchMeasuring ? (
          <button
            type="button"
            onClick={onStopMeasurement}
            className="h-9 px-4 rounded-lg border border-rose-500/50 bg-rose-500/12 text-rose-500 dark:text-rose-300 text-xs sm:text-sm font-semibold flex items-center gap-2 hover:bg-rose-500/20 transition-colors whitespace-nowrap shrink-0"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            <span>停止 ({progressCurrent}/{progressTotal})</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onRunAllMeasurements}
            disabled={isMeasuring}
            title="レート制限に配慮し、未実測または初期サンプルから5件ずつ実測します"
            className="h-9 px-4 rounded-lg bg-[#C5A572] text-[#090A0D] text-xs sm:text-sm font-semibold flex items-center gap-2 hover:bg-[#d2b587] disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {isMeasuring ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>計測中</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>5件ずつ実測</span>
              </>
            )}
          </button>
        )}
      </div>
    </header>
  );
};
