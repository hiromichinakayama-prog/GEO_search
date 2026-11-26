import {
  DEFAULT_BRAND_CONFIG,
  DEFAULT_HISTORY_SNAPSHOTS,
  DEFAULT_MEASUREMENTS,
  DEFAULT_QUERIES,
} from '../data/presetData';
import {
  BrandConfig,
  GeoIssue,
  HistoricalSnapshot,
  MeasurementRecord,
  OverallActionPlan,
  QueryActionProposal,
  TargetQuery,
} from '../types/geo';

const KEYS = {
  brandConfig: 'lexus_geo_brand_config_v1',
  engineFreeTierMigrated: 'lexus_geo_engine_freetier_v1',
  queries: 'lexus_geo_queries_v1',
  queriesPack50Merged: 'lexus_geo_queries_pack50_merged_v1',
  measurements: 'lexus_geo_measurements_v1',
  measurementsPack55Merged: 'lexus_geo_measurements_pack55_merged_v1',
  history: 'lexus_geo_history_v1',
  historyPack55Synced: 'lexus_geo_history_pack55_synced_v1',
  theme: 'lexus_geo_theme_v1',
  overallPlan: 'lexus_geo_overall_action_plan_v1',
  aiIssues: 'lexus_geo_ai_issues_v1',
  actionProposals: 'lexus_geo_action_proposals_v1',
  authToken: 'lexus_geo_auth_token_v1',
};

export const DEFAULT_OVERALL_ACTION_PLAN: OverallActionPlan = {
  generatedAt: '2026-11-16T11:55:00.000Z',
  modelLabel: '初期サンプル提案（Geminiで最新更新可）',
  isSample: true,
  strategySummary:
    'SUV・資産価値領域で確保している高い引用シェアを維持しつつ、公式URL引用が抜け落ちている「EV（RZ）・500万円台コンパクト（LBX/UX）・CPO保証」の3領域へ一次比較表とFAQ構造化データを集中実装します。',
  actions: [
    {
      priority: '高',
      targetArea: 'EV・BEV比較ページ (RZ / UX300e)',
      title: 'BEV比較スペック表と充電体験の一次情報化',
      detail:
        'lexus.jp/models/rz/ 内にWLTC航続距離・充電時間・レクサス電動化オーナーズサポート（急速充電特典）を輸入EV比較軸でHTMLテーブル化し、FAQPage構造化データを実装します。',
      expectedEffect: 'EV領域クエリでの公式URL引用獲得・ポジティブ推奨率改善',
    },
    {
      priority: '高',
      targetArea: 'エントリー・価格帯比較 (LBX / UX)',
      title: '400万〜500万円台コンパクト選定ガイドの整備',
      detail:
        'メルセデスA/GLA・BMW 1/X1と比較される価格・装備・維持費・残価率の対照表を公式特集ページとして公開し、AIがエントリー層向けに一次出典として参照できる構造にします。',
      expectedEffect: 'コンパクト・入門カテゴリの引用順位#1〜#2獲得',
    },
    {
      priority: '中',
      targetArea: 'CPO認定中古車・法人/節税領域',
      title: 'CPO保証年数・法人リース試算FAQのマークアップ',
      detail:
        'CPOの2年間走行距離無制限保証・定期点検内容と、NX/RXの残価設定・法人導入メリットをQ&A形式で明記し、購入・資産価値系プロンプトでの公式引用漏れを解消します。',
      expectedEffect: '購入・資産価値クエリの公式URL引用率100%化',
    },
  ],
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadBrandConfig(): BrandConfig {
  const raw = localStorage.getItem(KEYS.brandConfig);
  if (!raw) {
    localStorage.setItem(KEYS.engineFreeTierMigrated, '1');
    return DEFAULT_BRAND_CONFIG;
  }
  const parsed = safeParse<BrandConfig>(raw, DEFAULT_BRAND_CONFIG);
  if (localStorage.getItem(KEYS.engineFreeTierMigrated) !== '1') {
    const migrated: BrandConfig =
      parsed.engineMode === 'gemini_grounding'
        ? { ...parsed, engineMode: 'gemini_standard' }
        : parsed;
    localStorage.setItem(KEYS.brandConfig, JSON.stringify(migrated));
    localStorage.setItem(KEYS.engineFreeTierMigrated, '1');
    return migrated;
  }
  return parsed;
}

export function saveBrandConfig(config: BrandConfig): void {
  localStorage.setItem(KEYS.brandConfig, JSON.stringify(config));
}

export function loadQueries(): TargetQuery[] {
  const raw = localStorage.getItem(KEYS.queries);
  if (!raw) {
    localStorage.setItem(KEYS.queriesPack50Merged, '1');
    return DEFAULT_QUERIES;
  }

  const parsed = safeParse<TargetQuery[]>(raw, DEFAULT_QUERIES);
  const alreadyMerged = localStorage.getItem(KEYS.queriesPack50Merged) === '1';
  if (!alreadyMerged) {
    const existingIds = new Set(parsed.map((q) => q.id));
    const existingTexts = new Set(
      parsed.map((q) => q.query.trim().toLowerCase())
    );
    const additions = DEFAULT_QUERIES.filter(
      (dq) =>
        !existingIds.has(dq.id) &&
        !existingTexts.has(dq.query.trim().toLowerCase())
    );
    const merged = [...parsed, ...additions];
    localStorage.setItem(KEYS.queries, JSON.stringify(merged));
    localStorage.setItem(KEYS.queriesPack50Merged, '1');
    return merged;
  }

  return parsed;
}

export function saveQueries(queries: TargetQuery[]): void {
  localStorage.setItem(KEYS.queries, JSON.stringify(queries));
}

export function loadMeasurements(): MeasurementRecord[] {
  const raw = localStorage.getItem(KEYS.measurements);
  if (!raw) {
    localStorage.setItem(KEYS.measurementsPack55Merged, '1');
    return DEFAULT_MEASUREMENTS;
  }

  const parsed = safeParse<MeasurementRecord[]>(raw, DEFAULT_MEASUREMENTS);
  const alreadyMerged =
    localStorage.getItem(KEYS.measurementsPack55Merged) === '1';

  if (!alreadyMerged) {
    const measuredQueryIds = new Set(parsed.map((m) => m.queryId));
    const additions = DEFAULT_MEASUREMENTS.filter(
      (dm) => !measuredQueryIds.has(dm.queryId)
    );
    const merged = [...parsed, ...additions];
    localStorage.setItem(KEYS.measurements, JSON.stringify(merged));
    localStorage.setItem(KEYS.measurementsPack55Merged, '1');
    return merged;
  }

  return parsed;
}

export function saveMeasurements(records: MeasurementRecord[]): void {
  localStorage.setItem(KEYS.measurements, JSON.stringify(records));
}

export function loadHistorySnapshots(): HistoricalSnapshot[] {
  const raw = localStorage.getItem(KEYS.history);
  if (!raw) {
    localStorage.setItem(KEYS.historyPack55Synced, '1');
    return DEFAULT_HISTORY_SNAPSHOTS;
  }

  const parsed = safeParse<HistoricalSnapshot[]>(raw, DEFAULT_HISTORY_SNAPSHOTS);
  const alreadySynced = localStorage.getItem(KEYS.historyPack55Synced) === '1';
  if (!alreadySynced) {
    const updatedBaseline = DEFAULT_HISTORY_SNAPSHOTS.find(
      (s) => s.date === '2026-11-16'
    );
    if (updatedBaseline) {
      const next = parsed.map((snap) =>
        snap.date === '2026-11-16' && snap.totalQueries === 5
          ? updatedBaseline
          : snap
      );
      localStorage.setItem(KEYS.history, JSON.stringify(next));
      localStorage.setItem(KEYS.historyPack55Synced, '1');
      return next;
    }
    localStorage.setItem(KEYS.historyPack55Synced, '1');
  }

  return parsed;
}

export function saveHistorySnapshots(snapshots: HistoricalSnapshot[]): void {
  localStorage.setItem(KEYS.history, JSON.stringify(snapshots));
}

export function loadTheme(): 'dark' | 'light' {
  const saved = localStorage.getItem(KEYS.theme);
  return saved === 'light' ? 'light' : 'dark';
}

export function saveTheme(theme: 'dark' | 'light'): void {
  localStorage.setItem(KEYS.theme, theme);
}

export function loadOverallActionPlan(): OverallActionPlan {
  return safeParse<OverallActionPlan>(
    localStorage.getItem(KEYS.overallPlan),
    DEFAULT_OVERALL_ACTION_PLAN
  );
}

export function saveOverallActionPlan(plan: OverallActionPlan): void {
  localStorage.setItem(KEYS.overallPlan, JSON.stringify(plan));
}

export function loadAiIssues(): GeoIssue[] {
  return safeParse<GeoIssue[]>(localStorage.getItem(KEYS.aiIssues), []);
}

export function saveAiIssues(issues: GeoIssue[]): void {
  localStorage.setItem(KEYS.aiIssues, JSON.stringify(issues));
}

export function loadActionProposals(): Record<string, QueryActionProposal> {
  return safeParse<Record<string, QueryActionProposal>>(
    localStorage.getItem(KEYS.actionProposals),
    {}
  );
}

export function saveActionProposals(
  proposals: Record<string, QueryActionProposal>
): void {
  localStorage.setItem(KEYS.actionProposals, JSON.stringify(proposals));
}

export function loadAuthToken(): string | null {
  return localStorage.getItem(KEYS.authToken);
}

export function saveAuthToken(token: string): void {
  localStorage.setItem(KEYS.authToken, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(KEYS.authToken);
}

export function resetAllToPreset(): {
  brandConfig: BrandConfig;
  queries: TargetQuery[];
  measurements: MeasurementRecord[];
  history: HistoricalSnapshot[];
  overallPlan: OverallActionPlan;
  aiIssues: GeoIssue[];
} {
  saveBrandConfig(DEFAULT_BRAND_CONFIG);
  localStorage.setItem(KEYS.engineFreeTierMigrated, '1');
  saveQueries(DEFAULT_QUERIES);
  localStorage.setItem(KEYS.queriesPack50Merged, '1');
  saveMeasurements(DEFAULT_MEASUREMENTS);
  localStorage.setItem(KEYS.measurementsPack55Merged, '1');
  saveHistorySnapshots(DEFAULT_HISTORY_SNAPSHOTS);
  localStorage.setItem(KEYS.historyPack55Synced, '1');
  saveOverallActionPlan(DEFAULT_OVERALL_ACTION_PLAN);
  saveAiIssues([]);
  saveActionProposals({});
  return {
    brandConfig: DEFAULT_BRAND_CONFIG,
    queries: DEFAULT_QUERIES,
    measurements: DEFAULT_MEASUREMENTS,
    history: DEFAULT_HISTORY_SNAPSHOTS,
    overallPlan: DEFAULT_OVERALL_ACTION_PLAN,
    aiIssues: [],
  };
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportQueriesAndMeasurementsCsv(
  queries: TargetQuery[],
  latestByQueryId: Record<string, MeasurementRecord>,
  brandName: string,
  domain: string
): void {
  const headers = [
    'クエリ',
    'カテゴリ',
    '最終計測日時',
    `${brandName}言及`,
    `${domain}引用`,
    '引用順位',
    'センチメント',
    '検出キーワード',
    '言及競合ブランド',
    '引用URL一覧',
  ];

  const rows = queries.map((q) => {
    const m = latestByQueryId[q.id];
    if (!m) {
      return [
        q.query,
        q.category,
        '未計測',
        '-',
        '-',
        '-',
        '-',
        '-',
        '-',
        '-',
      ];
    }
    const compNames = m.competitors
      .filter((c) => c.mentioned)
      .map((c) => c.competitorName)
      .join(' / ');
    const urls = m.citations.map((c) => c.url).join(' | ');
    return [
      q.query,
      q.category,
      m.measuredAt,
      m.ownMentioned ? 'あり' : 'なし',
      m.ownCited ? 'あり' : 'なし',
      m.ownCitationRank ? `#${m.ownCitationRank}` : '-',
      m.sentiment,
      m.ownMatchedKeywords.join(' / '),
      compNames || 'なし',
      urls,
    ];
  });

  const csvLines = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lexus-geo-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseCsvToQueries(
  csvText: string
): Array<{ query: string; category: string }> {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: Array<{ query: string; category: string }> = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      if (ch === '"') {
        if (inQuotes && line[j + 1] === '"') {
          current += '"';
          j++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());

    const queryText = cells[0] || '';
    const categoryText = cells[1] || '一般比較';

    if (!queryText) continue;
    // Skip header line
    if (
      i === 0 &&
      (queryText.toLowerCase() === 'query' ||
        queryText === 'クエリ' ||
        queryText === '質問文' ||
        queryText === 'キーワード')
    ) {
      continue;
    }

    results.push({ query: queryText, category: categoryText });
  }

  return results;
}
