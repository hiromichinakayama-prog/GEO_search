import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { BrandSettingsView } from './components/BrandSettingsView';
import { CompetitorAnalysisView } from './components/CompetitorAnalysisView';
import { CompetitorBarChart } from './components/CompetitorBarChart';
import { CurrentIssuesPanel } from './components/CurrentIssuesPanel';
import { KpiStrip } from './components/KpiStrip';
import { PasswordGate } from './components/PasswordGate';
import { QueryDetailDrawer } from './components/QueryDetailDrawer';
import { QueryManagerView } from './components/QueryManagerView';
import { QueryTable } from './components/QueryTable';
import { Sidebar } from './components/Sidebar';
import { SovLineChart } from './components/SovLineChart';
import { TopBar } from './components/TopBar';
import {
  AppView,
  BrandConfig,
  GeoIssue,
  HistoricalSnapshot,
  MeasurementRecord,
  OverallActionPlan,
  QueryActionProposal,
  TargetQuery,
} from './types/geo';
import {
  computeDashboardKpis,
  getLatestMeasurementsByQuery,
  upsertTodaySnapshot,
} from './utils/analytics';
import { extractCurrentGeoIssues } from './utils/issueExtractor';
import {
  clearAuthToken,
  loadActionProposals,
  loadAiIssues,
  loadAuthToken,
  loadBrandConfig,
  loadHistorySnapshots,
  loadMeasurements,
  loadOverallActionPlan,
  loadQueries,
  loadTheme,
  resetAllToPreset,
  saveActionProposals,
  saveAiIssues,
  saveAuthToken,
  saveBrandConfig,
  saveHistorySnapshots,
  saveMeasurements,
  saveOverallActionPlan,
  saveQueries,
  saveTheme,
} from './utils/storage';

export default function App() {
  const [authToken, setAuthToken] = useState<string | null>(() => loadAuthToken());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(() =>
    Boolean(loadAuthToken())
  );

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [brandConfig, setBrandConfig] = useState<BrandConfig>(() =>
    loadBrandConfig()
  );
  const [queries, setQueries] = useState<TargetQuery[]>(() => loadQueries());
  const [measurements, setMeasurements] = useState<MeasurementRecord[]>(() =>
    loadMeasurements()
  );
  const [historySnapshots, setHistorySnapshots] = useState<
    HistoricalSnapshot[]
  >(() => loadHistorySnapshots());
  const [overallPlan, setOverallPlan] = useState<OverallActionPlan>(() =>
    loadOverallActionPlan()
  );
  const [isProposingOverall, setIsProposingOverall] = useState(false);
  const [overallPlanError, setOverallPlanError] = useState<string | null>(null);
  const [aiIssues, setAiIssues] = useState<GeoIssue[]>(() => loadAiIssues());
  const [isAnalyzingAiIssues, setIsAnalyzingAiIssues] = useState(false);
  const [actionProposals, setActionProposals] = useState<
    Record<string, QueryActionProposal>
  >(() => loadActionProposals());
  const [proposingQueryId, setProposingQueryId] = useState<string | null>(null);
  const [proposalError, setProposalError] = useState<string | null>(null);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedQueryId, setSelectedQueryId] = useState<string | null>(null);

  // Measurement Execution State
  const [isBatchMeasuring, setIsBatchMeasuring] = useState(false);
  const [measuringQueryId, setMeasuringQueryId] = useState<string | null>(null);
  const [progressCurrent, setProgressCurrent] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);
  const [currentQueryLabel, setCurrentQueryLabel] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isGroundingQuotaError, setIsGroundingQuotaError] = useState(false);
  const [isDownloadingSource, setIsDownloadingSource] = useState(false);
  const stopRequestedRef = useRef(false);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Verify saved auth token with server on mount
  useEffect(() => {
    const token = loadAuthToken();
    if (!token) {
      setIsAuthenticated(false);
      setIsCheckingAuth(false);
      return;
    }
    let cancelled = false;
    fetch('/api/auth/status', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data: { authenticated?: boolean }) => {
        if (cancelled) return;
        if (data.authenticated) {
          setAuthToken(token);
          setIsAuthenticated(true);
        } else {
          clearAuthToken();
          setAuthToken(null);
          setIsAuthenticated(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsAuthenticated(false);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsCheckingAuth(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAuthenticated = useCallback((token: string) => {
    saveAuthToken(token);
    setAuthToken(token);
    setIsAuthenticated(true);
    setIsCheckingAuth(false);
  }, []);

  const handleLockScreen = useCallback(() => {
    clearAuthToken();
    setAuthToken(null);
    setIsAuthenticated(false);
    setSelectedQueryId(null);
  }, []);

  // Computed analytics
  const latestByQueryId = useMemo(
    () => getLatestMeasurementsByQuery(measurements),
    [measurements]
  );

  const kpis = useMemo(
    () =>
      computeDashboardKpis(
        queries,
        latestByQueryId,
        brandConfig,
        historySnapshots
      ),
    [queries, latestByQueryId, brandConfig, historySnapshots]
  );

  const autoIssues = useMemo(
    () =>
      extractCurrentGeoIssues(queries, latestByQueryId, brandConfig, kpis),
    [queries, latestByQueryId, brandConfig, kpis]
  );

  const selectedQuery = useMemo(
    () => queries.find((q) => q.id === selectedQueryId) || null,
    [queries, selectedQueryId]
  );

  const recordsForSelectedQuery = useMemo(() => {
    if (!selectedQueryId) return [];
    return measurements
      .filter((m) => m.queryId === selectedQueryId)
      .sort(
        (a, b) =>
          new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime()
      );
  }, [measurements, selectedQueryId]);

  const executeSingleApiCall = useCallback(
    async (
      target: TargetQuery,
      config: BrandConfig
    ): Promise<MeasurementRecord> => {
      const response = await fetch('/api/geo/measure', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          query: target.query,
          queryId: target.id,
          brandConfig: config,
        }),
      });

      const payload = (await response.json()) as {
        measurement?: MeasurementRecord;
        error?: string;
        code?: string;
      };

      if (response.status === 401) {
        handleLockScreen();
      }

      if (!response.ok || !payload.measurement) {
        const err = new Error(
          payload.error || `計測APIがエラー (${response.status}) を返しました。`
        ) as Error & { code?: string };
        err.code = payload.code;
        throw err;
      }
      return payload.measurement;
    },
    [authToken, handleLockScreen]
  );

  const commitMeasurementAndSnapshot = useCallback(
    (
      newRecords: MeasurementRecord[],
      currentQueries: TargetQuery[],
      currentConfig: BrandConfig
    ) => {
      setMeasurements((prev) => {
        const updated = [...newRecords, ...prev];
        saveMeasurements(updated);

        const nextLatest = getLatestMeasurementsByQuery(updated);
        setHistorySnapshots((prevSnaps) => {
          const nextKpis = computeDashboardKpis(
            currentQueries,
            nextLatest,
            currentConfig,
            prevSnaps
          );
          const nextSnaps = upsertTodaySnapshot(prevSnaps, nextKpis);
          saveHistorySnapshots(nextSnaps);
          return nextSnaps;
        });

        return updated;
      });
    },
    []
  );

  const handleMeasureSingle = useCallback(
    async (target: TargetQuery) => {
      if (isBatchMeasuring || measuringQueryId) return;
      setErrorMessage(null);
      setIsGroundingQuotaError(false);
      setMeasuringQueryId(target.id);
      setProgressCurrent(0);
      setProgressTotal(1);
      setCurrentQueryLabel(target.query);

      try {
        const record = await executeSingleApiCall(target, brandConfig);
        commitMeasurementAndSnapshot([record], queries, brandConfig);
        setProgressCurrent(1);
      } catch (err) {
        const errCode = (err as { code?: string })?.code;
        setIsGroundingQuotaError(errCode === 'GROUNDING_QUOTA_EXCEEDED');
        setErrorMessage(
          err instanceof Error
            ? err.message
            : '計測の実行中に予期しないエラーが発生しました。'
        );
      } finally {
        setMeasuringQueryId(null);
      }
    },
    [
      isBatchMeasuring,
      measuringQueryId,
      executeSingleApiCall,
      brandConfig,
      commitMeasurementAndSnapshot,
      queries,
    ]
  );

  const runBatchForList = useCallback(
    async (targetList: TargetQuery[]) => {
      if (isBatchMeasuring || measuringQueryId) return;
      if (targetList.length === 0) {
        setErrorMessage('実行対象のクエリがありません。');
        return;
      }

      stopRequestedRef.current = false;
      setErrorMessage(null);
      setIsGroundingQuotaError(false);
      setIsBatchMeasuring(true);
      setProgressCurrent(0);
      setProgressTotal(targetList.length);

      try {
        for (let i = 0; i < targetList.length; i++) {
          if (stopRequestedRef.current) break;
          const q = targetList[i];
          setMeasuringQueryId(q.id);
          setCurrentQueryLabel(q.query);
          const record = await executeSingleApiCall(q, brandConfig);
          commitMeasurementAndSnapshot([record], queries, brandConfig);
          setProgressCurrent(i + 1);

          // Gentle pacing to avoid bursting free-tier RPM limits
          if (i < targetList.length - 1 && !stopRequestedRef.current) {
            await new Promise((resolve) => setTimeout(resolve, 1200));
          }
        }
      } catch (err) {
        const errCode = (err as { code?: string })?.code;
        setIsGroundingQuotaError(errCode === 'GROUNDING_QUOTA_EXCEEDED');
        setErrorMessage(
          err instanceof Error
            ? err.message
            : '一括計測の実行中にエラーが発生しました。'
        );
      } finally {
        stopRequestedRef.current = false;
        setIsBatchMeasuring(false);
        setMeasuringQueryId(null);
        setCurrentQueryLabel('');
      }
    },
    [
      isBatchMeasuring,
      measuringQueryId,
      queries,
      executeSingleApiCall,
      brandConfig,
      commitMeasurementAndSnapshot,
    ]
  );

  // Free-tier friendly: run up to 5 queries at once (unmeasured -> sample -> oldest live)
  const handleRunAllMeasurements = useCallback(() => {
    if (queries.length === 0) {
      setErrorMessage('計測対象のクエリが登録されていません。クエリ管理から追加してください。');
      return;
    }
    const unmeasured = queries.filter((q) => !latestByQueryId[q.id]);
    const sampleOnly = queries.filter((q) => latestByQueryId[q.id]?.isSample);
    const liveOldest = queries
      .filter((q) => latestByQueryId[q.id] && !latestByQueryId[q.id].isSample)
      .sort(
        (a, b) =>
          new Date(latestByQueryId[a.id].measuredAt).getTime() -
          new Date(latestByQueryId[b.id].measuredAt).getTime()
      );

    const prioritizedBatch = [...unmeasured, ...sampleOnly, ...liveOldest].slice(
      0,
      5
    );
    void runBatchForList(prioritizedBatch);
  }, [queries, latestByQueryId, runBatchForList]);

  const handleRunUnmeasuredMeasurements = useCallback(() => {
    const unmeasured = queries.filter((q) => !latestByQueryId[q.id]);
    if (unmeasured.length === 0) return;
    void runBatchForList(unmeasured.slice(0, 5));
  }, [queries, latestByQueryId, runBatchForList]);

  const handleStopMeasurement = useCallback(() => {
    stopRequestedRef.current = true;
  }, []);

  const handleSaveBrandConfig = (nextConfig: BrandConfig) => {
    setBrandConfig(nextConfig);
    saveBrandConfig(nextConfig);
  };

  const handleAddQueries = (
    items: Array<{ query: string; category: string }>
  ): number => {
    const existingSet = new Set(queries.map((q) => q.query.trim().toLowerCase()));
    const toAdd: TargetQuery[] = [];

    for (const item of items) {
      const clean = item.query.trim();
      if (!clean || existingSet.has(clean.toLowerCase())) continue;
      existingSet.add(clean.toLowerCase());
      toAdd.push({
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        query: clean,
        category: item.category || '一般比較',
        createdAt: new Date().toISOString(),
      });
    }

    if (toAdd.length > 0) {
      const next = [...toAdd, ...queries];
      setQueries(next);
      saveQueries(next);
    }
    return toAdd.length;
  };

  const handleDeleteQuery = (id: string) => {
    const next = queries.filter((q) => q.id !== id);
    setQueries(next);
    saveQueries(next);
    if (selectedQueryId === id) {
      setSelectedQueryId(null);
    }
  };

  const handleResetDemo = () => {
    const restored = resetAllToPreset();
    setBrandConfig(restored.brandConfig);
    setQueries(restored.queries);
    setMeasurements(restored.measurements);
    setHistorySnapshots(restored.history);
    setOverallPlan(restored.overallPlan);
    setAiIssues(restored.aiIssues);
    setActionProposals({});
    setProposalError(null);
    setOverallPlanError(null);
    setErrorMessage(null);
  };

  const handleGenerateOverallPlan = useCallback(async () => {
    if (isProposingOverall) return;
    setOverallPlanError(null);
    setIsProposingOverall(true);

    const catMap: Record<
      string,
      { category: string; total: number; mentioned: number; cited: number; positive: number }
    > = {};
    for (const q of queries) {
      const m = latestByQueryId[q.id];
      if (!m) continue;
      if (!catMap[q.category]) {
        catMap[q.category] = {
          category: q.category,
          total: 0,
          mentioned: 0,
          cited: 0,
          positive: 0,
        };
      }
      catMap[q.category].total += 1;
      if (m.ownMentioned) catMap[q.category].mentioned += 1;
      if (m.ownCited) catMap[q.category].cited += 1;
      if (m.sentiment === 'positive') catMap[q.category].positive += 1;
    }

    try {
      const response = await fetch('/api/geo/propose-overall-actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          brandConfig,
          kpis: {
            measuredCount: kpis.measuredCount,
            totalQueries: kpis.totalQueries,
            ownMentionRate: kpis.ownMentionRate,
            ownCitationRate: kpis.ownCitationRate,
            ownPositiveRate: kpis.ownPositiveRate,
            ownSovRank: kpis.ownSovRank,
            ownSovShare: kpis.ownSovShare,
          },
          issues: aiIssues.length > 0 ? aiIssues : autoIssues,
          categoryBreakdown: Object.values(catMap),
        }),
      });
      if (response.status === 401) {
        handleLockScreen();
      }
      const payload = (await response.json()) as {
        plan?: OverallActionPlan;
        error?: string;
      };
      if (!response.ok || !payload.plan) {
        throw new Error(
          payload.error || `全体対策案APIがエラー (${response.status}) を返しました。`
        );
      }
      setOverallPlan(payload.plan);
      saveOverallActionPlan(payload.plan);
    } catch (err) {
      setOverallPlanError(
        err instanceof Error ? err.message : '全体対策案の生成に失敗しました。'
      );
    } finally {
      setIsProposingOverall(false);
    }
  }, [isProposingOverall, queries, latestByQueryId, brandConfig, kpis, aiIssues, autoIssues, authToken, handleLockScreen]);

  const handleGenerateActionProposal = useCallback(
    async (query: TargetQuery, record: MeasurementRecord) => {
      setProposalError(null);
      setProposingQueryId(query.id);
      try {
        const response = await fetch('/api/geo/propose-actions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify({
            queryId: query.id,
            query: query.query,
            category: query.category,
            brandConfig,
            record,
          }),
        });
        if (response.status === 401) {
          handleLockScreen();
        }
        const payload = (await response.json()) as {
          proposal?: QueryActionProposal;
          error?: string;
        };
        if (!response.ok || !payload.proposal) {
          throw new Error(
            payload.error || `対策案生成APIがエラー (${response.status}) を返しました。`
          );
        }
        const savedProposal: QueryActionProposal = {
          ...payload.proposal,
          queryId: query.id,
          recordId: record.id,
        };
        setActionProposals((prev) => {
          const next = { ...prev, [query.id]: savedProposal };
          saveActionProposals(next);
          return next;
        });
      } catch (err) {
        setProposalError(
          err instanceof Error ? err.message : '対策案の生成に失敗しました。'
        );
      } finally {
        setProposingQueryId(null);
      }
    },
    [brandConfig, authToken, handleLockScreen]
  );

  const handleRunAiIssueAnalysis = async () => {
    if (isAnalyzingAiIssues) return;
    const summaryRows = queries
      .map((q) => {
        const m = latestByQueryId[q.id];
        if (!m) return null;
        return {
          queryId: q.id,
          queryText: q.query,
          ownMentioned: m.ownMentioned,
          ownCited: m.ownCited,
          ownCitationRank: m.ownCitationRank,
          sentiment: m.sentiment,
          sentimentReason: m.sentimentReason,
          competitorsCited: m.competitors
            .filter((c) => c.cited)
            .map((c) => `${c.competitorName}(#${c.citationRank ?? '-'})`),
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (summaryRows.length === 0) {
      setErrorMessage('課題分析を行うには、まず1件以上のクエリを計測してください。');
      return;
    }

    setErrorMessage(null);
    setIsAnalyzingAiIssues(true);
    try {
      const response = await fetch('/api/geo/analyze-issues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ brandConfig, summaryRows }),
      });
      if (response.status === 401) {
        handleLockScreen();
      }
      const payload = (await response.json()) as {
        issues?: GeoIssue[];
        error?: string;
      };
      if (!response.ok || !payload.issues) {
        throw new Error(
          payload.error || `課題分析APIがエラー (${response.status}) を返しました。`
        );
      }
      setAiIssues(payload.issues);
      saveAiIssues(payload.issues);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'AI課題分析の実行中にエラーが発生しました。'
      );
    } finally {
      setIsAnalyzingAiIssues(false);
    }
  };

  const handleClearAiIssues = () => {
    setAiIssues([]);
    saveAiIssues([]);
  };

  const handleDownloadSourceZip = useCallback(async () => {
    if (isDownloadingSource) return;
    setErrorMessage(null);
    setIsDownloadingSource(true);
    try {
      const response = await fetch('/api/geo/export-source', {
        method: 'GET',
        headers: {
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
      });
      if (response.status === 401) {
        handleLockScreen();
        return;
      }
      if (!response.ok) {
        let errText = `ソースコードZIPの取得に失敗しました (${response.status})。`;
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload.error) errText = payload.error;
        } catch {
          // Ignore non-JSON error body
        }
        throw new Error(errText);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'lexus-geo-tracker-source.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'ソースコードZIPのダウンロード中にエラーが発生しました。'
      );
    } finally {
      setIsDownloadingSource(false);
    }
  }, [isDownloadingSource, authToken, handleLockScreen]);

  const isMeasuring = isBatchMeasuring || measuringQueryId !== null;

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)] text-xs">
        認証状態を確認中...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <PasswordGate onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Left Sidebar Navigation */}
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        brandConfig={brandConfig}
        queryCount={queries.length}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onResetDemo={handleResetDemo}
        onLockScreen={handleLockScreen}
        onDownloadSourceZip={handleDownloadSourceZip}
        isDownloadingSource={isDownloadingSource}
      />

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeView={activeView}
          brandName={brandConfig.brandName}
          isMeasuring={isMeasuring}
          isBatchMeasuring={isBatchMeasuring}
          progressCurrent={progressCurrent}
          progressTotal={progressTotal}
          currentQueryLabel={currentQueryLabel}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
          onRunAllMeasurements={handleRunAllMeasurements}
          onStopMeasurement={handleStopMeasurement}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6">
          {/* Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 flex items-start justify-between gap-3 text-xs text-rose-500 dark:text-rose-300"
            >
              <div className="flex items-start gap-2.5 flex-1">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <p className="leading-relaxed">{errorMessage}</p>
                  {isGroundingQuotaError && brandConfig.engineMode !== 'gemini_standard' && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated: BrandConfig = {
                          ...brandConfig,
                          engineMode: 'gemini_standard',
                        };
                        handleSaveBrandConfig(updated);
                        setErrorMessage(null);
                        setIsGroundingQuotaError(false);
                      }}
                      className="h-7 px-3 rounded-md bg-[#C5A572] text-[#090A0D] text-[11px] font-semibold hover:bg-[#d2b587] transition-colors"
                    >
                      無料枠対応モード（検索なし）に切り替える
                    </button>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setIsGroundingQuotaError(false);
                }}
                className="p-1 rounded hover:bg-rose-500/15 shrink-0"
                aria-label="エラーを閉じる"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Mobile Progress Banner */}
          {isMeasuring && (
            <div className="md:hidden rounded-xl border border-[#C5A572]/40 bg-[var(--bg-surface)] px-4 py-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-primary)] truncate">
                  計測中: {currentQueryLabel}
                </span>
                <span className="font-mono tabular-nums text-[var(--accent-gold)] ml-2">
                  {progressCurrent}/{progressTotal}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-gold)] transition-all duration-300"
                  style={{
                    width: `${
                      progressTotal > 0
                        ? Math.round((progressCurrent / progressTotal) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {activeView === 'dashboard' && (
            <>
              <KpiStrip kpis={kpis} brandConfig={brandConfig} />

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className="xl:col-span-7">
                  <SovLineChart
                    snapshots={historySnapshots}
                    brandConfig={brandConfig}
                  />
                </div>
                <div className="xl:col-span-5">
                  <CompetitorBarChart kpis={kpis} brandConfig={brandConfig} />
                </div>
              </div>

              <CurrentIssuesPanel
                autoIssues={autoIssues}
                aiIssues={aiIssues}
                overallPlan={overallPlan}
                isAnalyzingAi={isAnalyzingAiIssues}
                isProposingOverall={isProposingOverall}
                overallPlanError={overallPlanError}
                onRunAiAnalysis={handleRunAiIssueAnalysis}
                onClearAiIssues={handleClearAiIssues}
                onGenerateOverallPlan={handleGenerateOverallPlan}
                onOpenQueryById={(qId) => setSelectedQueryId(qId)}
                queries={queries}
              />

              <QueryTable
                queries={queries}
                latestByQueryId={latestByQueryId}
                brandConfig={brandConfig}
                measuringQueryId={measuringQueryId}
                isBatchMeasuring={isBatchMeasuring}
                onSelectRecord={(q) => setSelectedQueryId(q.id)}
                onMeasureSingle={handleMeasureSingle}
                onMeasureFiltered={runBatchForList}
                onNavigateToQueries={() => setActiveView('queries')}
              />
            </>
          )}

          {activeView === 'queries' && (
            <QueryManagerView
              queries={queries}
              latestByQueryId={latestByQueryId}
              brandConfig={brandConfig}
              measuringQueryId={measuringQueryId}
              isBatchMeasuring={isBatchMeasuring}
              onAddQueries={handleAddQueries}
              onDeleteQuery={handleDeleteQuery}
              onMeasureSingle={handleMeasureSingle}
              onMeasureUnmeasured={handleRunUnmeasuredMeasurements}
              onMeasureFiltered={runBatchForList}
              onSelectRecord={(q) => setSelectedQueryId(q.id)}
            />
          )}

          {activeView === 'competitors' && (
            <CompetitorAnalysisView
              queries={queries}
              latestByQueryId={latestByQueryId}
              brandConfig={brandConfig}
              kpis={kpis}
              onSelectRecord={(q) => setSelectedQueryId(q.id)}
            />
          )}

          {activeView === 'settings' && (
            <BrandSettingsView
              brandConfig={brandConfig}
              onSaveConfig={handleSaveBrandConfig}
              onDownloadSourceZip={handleDownloadSourceZip}
              isDownloadingSource={isDownloadingSource}
            />
          )}
        </main>
      </div>

      {/* Query Response & Citations Detail Drawer */}
      <QueryDetailDrawer
        query={selectedQuery}
        recordsForQuery={recordsForSelectedQuery}
        brandConfig={brandConfig}
        isMeasuringThis={
          selectedQuery !== null && measuringQueryId === selectedQuery.id
        }
        proposal={
          selectedQuery ? actionProposals[selectedQuery.id] : undefined
        }
        isProposing={
          selectedQuery !== null && proposingQueryId === selectedQuery.id
        }
        proposalError={proposalError}
        onGenerateProposal={handleGenerateActionProposal}
        onClose={() => {
          setSelectedQueryId(null);
          setProposalError(null);
        }}
        onMeasureSingle={handleMeasureSingle}
      />
    </div>
  );
}
