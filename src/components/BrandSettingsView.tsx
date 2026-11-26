import React, { useState } from 'react';
import { Check, Download, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { BrandConfig, CompetitorConfig, EngineMode } from '../types/geo';

interface BrandSettingsViewProps {
  brandConfig: BrandConfig;
  onSaveConfig: (next: BrandConfig) => void;
  onDownloadSourceZip: () => void;
  isDownloadingSource: boolean;
}

const COMP_COLORS = ['#5B8DEF', '#8B7AE8', '#34B399', '#E06C75'];

export const BrandSettingsView: React.FC<BrandSettingsViewProps> = ({
  brandConfig,
  onSaveConfig,
  onDownloadSourceZip,
  isDownloadingSource,
}) => {
  const [brandName, setBrandName] = useState(brandConfig.brandName);
  const [keywordsText, setKeywordsText] = useState(brandConfig.keywords.join(', '));
  const [domain, setDomain] = useState(brandConfig.domain);
  const [competitors, setCompetitors] = useState<
    Array<{
      id: string;
      name: string;
      keywordsText: string;
      domain: string;
      color: string;
    }>
  >(
    brandConfig.competitors.map((c) => ({
      id: c.id,
      name: c.name,
      keywordsText: c.keywords.join(', '),
      domain: c.domain,
      color: c.color,
    }))
  );
  const [engineMode, setEngineMode] = useState<EngineMode>(brandConfig.engineMode);
  const [externalSerpProvider, setExternalSerpProvider] = useState(
    brandConfig.externalSerpProvider
  );
  const [externalSerpEndpoint, setExternalSerpEndpoint] = useState(
    brandConfig.externalSerpEndpoint
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const parseKeywords = (raw: string): string[] =>
    raw
      .split(/[,、]/)
      .map((s) => s.trim())
      .filter(Boolean);

  const handleAddCompetitor = () => {
    if (competitors.length >= 4) return;
    const idx = competitors.length;
    setCompetitors((prev) => [
      ...prev,
      {
        id: `comp-${Date.now()}`,
        name: '',
        keywordsText: '',
        domain: '',
        color: COMP_COLORS[idx % COMP_COLORS.length],
      },
    ]);
  };

  const handleRemoveCompetitor = (id: string) => {
    setCompetitors((prev) => prev.filter((c) => c.id !== id));
  };

  const handleCompetitorChange = (
    id: string,
    field: 'name' | 'keywordsText' | 'domain',
    value: string
  ) => {
    setCompetitors((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCompetitors: CompetitorConfig[] = competitors
      .filter((c) => c.name.trim() || c.domain.trim())
      .slice(0, 4)
      .map((c, idx) => ({
        id: c.id,
        name: c.name.trim() || `競合 ${idx + 1}`,
        keywords: parseKeywords(c.keywordsText),
        domain: c.domain.trim(),
        color: c.color,
      }));

    onSaveConfig({
      brandName: brandName.trim() || 'LEXUS',
      keywords: parseKeywords(keywordsText),
      domain: domain.trim() || 'lexus.jp',
      competitors: cleanedCompetitors,
      engineMode,
      externalSerpProvider,
      externalSerpEndpoint: externalSerpEndpoint.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="max-w-4xl space-y-6">
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Own Brand Configuration */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            自社ブランド・対象ドメイン設定
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            AI回答のテキスト解析時に「言及」と判定する表記ゆれ・主要車種、および「公式URL引用」と判定するドメインを設定します。
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="own-brand-name"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              自社ブランド名（表示名）
            </label>
            <input
              id="own-brand-name"
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="own-domain"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              自社ドメイン / URL
            </label>
            <input
              id="own-domain"
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="lexus.jp"
              className="w-full h-10 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="own-keywords"
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            言及判定キーワード・主要車種名（カンマ区切り）
          </label>
          <input
            id="own-keywords"
            type="text"
            value={keywordsText}
            onChange={(e) => setKeywordsText(e.target.value)}
            placeholder="LEXUS, レクサス, NX, RX, LX, RZ, LBX, UX"
            className="w-full h-10 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
          />
          <p className="text-[11px] text-[var(--text-muted)]">
            認識対象（{parseKeywords(keywordsText).length}語）:{' '}
            {parseKeywords(keywordsText).join(' · ')}
          </p>
        </div>
      </section>

      {/* Competitor Configuration */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              競合ブランド設定（最大4社）
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Share of Voice比較および同時言及・引用の判定に使用する競合ブランドを登録します。
            </p>
          </div>
          {competitors.length < 4 && (
            <button
              type="button"
              onClick={handleAddCompetitor}
              className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>競合を追加</span>
            </button>
          )}
        </div>

        <div className="space-y-4">
          {competitors.map((comp, index) => (
            <div
              key={comp.id}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: comp.color }}
                  />
                  <span>競合 #{index + 1}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveCompetitor(comp.id)}
                  className="text-xs text-[var(--text-muted)] hover:text-rose-500 inline-flex items-center gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>削除</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] text-[var(--text-muted)]">
                    ブランド名
                  </label>
                  <input
                    type="text"
                    value={comp.name}
                    onChange={(e) =>
                      handleCompetitorChange(comp.id, 'name', e.target.value)
                    }
                    placeholder="Mercedes-Benz"
                    className="w-full h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[var(--text-muted)]">
                    公式ドメイン
                  </label>
                  <input
                    type="text"
                    value={comp.domain}
                    onChange={(e) =>
                      handleCompetitorChange(comp.id, 'domain', e.target.value)
                    }
                    placeholder="mercedes-benz.co.jp"
                    className="w-full h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] text-[var(--text-muted)]">
                  検出キーワード・車種名（カンマ区切り）
                </label>
                <input
                  type="text"
                  value={comp.keywordsText}
                  onChange={(e) =>
                    handleCompetitorChange(comp.id, 'keywordsText', e.target.value)
                  }
                  placeholder="Mercedes-Benz, メルセデス・ベンツ, GLC, GLE"
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Measurement Engine Configuration */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            AI検索・計測エンジン設定
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            標準ではサーバーサイドの Gemini API（Google 検索グラウンディング有効）を使用してリアルタイムに引用URLと回答を取得します。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setEngineMode('gemini_standard')}
            className={`text-left rounded-lg border p-4 space-y-1.5 transition-colors ${
              engineMode === 'gemini_standard'
                ? 'border-[#C5A572] bg-[#C5A572]/10'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]/50'
            }`}
          >
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              無料枠対応モード（検索なし / 推奨）
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Gemini 3.1 Flash Lite を使用し、無料枠（1日500回・1分15回）でAI回答全文・自社/競合の言及率・ポジティブ推奨率をリアルタイム計測します（公式URL引用は取得対象外）。
            </p>
          </button>

          <button
            type="button"
            onClick={() => setEngineMode('gemini_grounding')}
            className={`text-left rounded-lg border p-4 space-y-1.5 transition-colors ${
              engineMode === 'gemini_grounding'
                ? 'border-[#C5A572] bg-[#C5A572]/10'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]/50'
            }`}
          >
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              検索グラウンディング有効（課金設定キー用）
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Google検索と連動し、lexus.jp 等の公式URL引用順位まで取得します。無料プランでは検索連動の上限が 0 のため、Google Cloud の課金設定が有効なキーでご利用ください。
            </p>
          </button>

          <button
            type="button"
            onClick={() => setEngineMode('external_serp')}
            className={`text-left rounded-lg border p-4 space-y-1.5 transition-colors ${
              engineMode === 'external_serp'
                ? 'border-[#C5A572] bg-[#C5A572]/10'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]/50'
            }`}
          >
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              外部 SERP / AIO データソース設定（拡張用）
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              将来的な外部Google AI Overview取得プロキシ（SerpApi等）の連携先プロバイダを記録します（未指定時は検索付きGeminiで動作）。
            </p>
          </button>
        </div>

        {engineMode === 'external_serp' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                連携プロバイダ種別
              </label>
              <select
                value={externalSerpProvider}
                onChange={(e) => setExternalSerpProvider(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)]"
              >
                <option value="SerpApi Google AI Overview (Future)">
                  SerpApi Google AI Overview
                </option>
                <option value="DataForSEO SERP AI Overview">
                  DataForSEO SERP AI Overview
                </option>
                <option value="Custom Server Webhook">Custom Server Proxy</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                カスタムプロキシ URL（任意・認証情報はサーバー環境変数管理）
              </label>
              <input
                type="url"
                value={externalSerpEndpoint}
                onChange={(e) => setExternalSerpEndpoint(e.target.value)}
                placeholder="https://serp-proxy.internal/aio"
                className="w-full h-9 px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-mono text-[var(--text-primary)]"
              />
            </div>
          </div>
        )}
      </section>

      {/* Save Footer */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-xs text-[var(--accent-gold)] flex items-center gap-1.5">
          {savedNotice && (
            <>
              <Check className="h-4 w-4" />
              <span>ブランド設定をブラウザに保存しました。</span>
            </>
          )}
        </div>
        <button
          type="submit"
          className="h-10 px-5 rounded-lg bg-[#C5A572] text-[#090A0D] text-xs sm:text-sm font-semibold hover:bg-[#d2b587] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Save className="h-4 w-4" />
          <span>設定を保存</span>
        </button>
      </div>
    </form>

    {/* Source Code Export for Handover */}
    <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          開発引き継ぎ・ソースコード書き出し（ZIP）
        </h2>
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          別アカウントの Google AI Studio（GitHub経由のインポート）やローカル環境へプロジェクトを引き継ぐためのソースコード一式をダウンロードします（APIキーやシークレット情報は含まれません）。
        </p>
      </div>
      <button
        type="button"
        onClick={onDownloadSourceZip}
        disabled={isDownloadingSource}
        className="h-10 px-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
      >
        {isDownloadingSource ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)]" />
            <span>ZIPを作成中...</span>
          </>
        ) : (
          <>
            <Download className="h-4 w-4 text-[var(--accent-gold)]" />
            <span>ソースコードZIPをダウンロード</span>
          </>
        )}
      </button>
    </section>
    </div>
  );
};
