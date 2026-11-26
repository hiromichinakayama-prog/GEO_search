import {
  BrandConfig,
  BrandMetricPoint,
  HistoricalSnapshot,
  MeasurementRecord,
  TargetQuery,
} from '../types/geo';

export interface DashboardKpis {
  measuredCount: number;
  totalQueries: number;
  ownMentionRate: number;
  ownMentionCount: number;
  ownCitationRate: number;
  ownCitationCount: number;
  citationEligibleCount: number;
  avgCitationRank: number | null;
  ownPositiveRate: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  ownSovRank: number;
  ownSovShare: number;
  totalTrackedBrands: number;
  mentionDelta: number | null;
  citationDelta: number | null;
  positiveDelta: number | null;
  sovRankDelta: number | null;
  brandComparisons: BrandMetricPoint[];
}

export function getLatestMeasurementsByQuery(
  measurements: MeasurementRecord[]
): Record<string, MeasurementRecord> {
  const map: Record<string, MeasurementRecord> = {};
  const sorted = [...measurements].sort(
    (a, b) => new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime()
  );
  for (const m of sorted) {
    if (!map[m.queryId]) {
      map[m.queryId] = m;
    }
  }
  return map;
}

export function computeDashboardKpis(
  queries: TargetQuery[],
  latestByQueryId: Record<string, MeasurementRecord>,
  brandConfig: BrandConfig,
  historySnapshots: HistoricalSnapshot[]
): DashboardKpis {
  const activeRecords = queries
    .map((q) => latestByQueryId[q.id])
    .filter((m): m is MeasurementRecord => Boolean(m));

  const measuredCount = activeRecords.length;
  const totalQueries = queries.length;

  const ownMentionCount = activeRecords.filter((m) => m.ownMentioned).length;
  const citationEligibleRecords = activeRecords.filter(
    (m) => m.searchGroundingUsed !== false
  );
  const citationEligibleCount = citationEligibleRecords.length;
  const ownCitationCount = citationEligibleRecords.filter((m) => m.ownCited).length;

  const ownMentionRate =
    measuredCount > 0 ? Math.round((ownMentionCount / measuredCount) * 1000) / 10 : 0;
  const ownCitationRate =
    citationEligibleCount > 0
      ? Math.round((ownCitationCount / citationEligibleCount) * 1000) / 10
      : 0;

  const citationRanks = activeRecords
    .map((m) => m.ownCitationRank)
    .filter((r): r is number => typeof r === 'number' && r > 0);
  const avgCitationRank =
    citationRanks.length > 0
      ? Math.round(
          (citationRanks.reduce((acc, r) => acc + r, 0) / citationRanks.length) * 10
        ) / 10
      : null;

  const mentionedRecords = activeRecords.filter((m) => m.ownMentioned);
  const positiveCount = mentionedRecords.filter((m) => m.sentiment === 'positive').length;
  const neutralCount = mentionedRecords.filter((m) => m.sentiment === 'neutral').length;
  const negativeCount = mentionedRecords.filter((m) => m.sentiment === 'negative').length;

  const ownPositiveRate =
    mentionedRecords.length > 0
      ? Math.round((positiveCount / mentionedRecords.length) * 1000) / 10
      : 0;

  // Build brand comparison metrics across own brand + competitors
  const rawBrands = [
    {
      brandId: 'own',
      brandName: brandConfig.brandName,
      mentionCount: ownMentionCount,
      citationCount: ownCitationCount,
    },
    ...brandConfig.competitors.map((comp) => {
      const mCount = activeRecords.filter((rec) =>
        rec.competitors.some((c) => c.competitorId === comp.id && c.mentioned)
      ).length;
      const cCount = citationEligibleRecords.filter((rec) =>
        rec.competitors.some((c) => c.competitorId === comp.id && c.cited)
      ).length;
      return {
        brandId: comp.id,
        brandName: comp.name,
        mentionCount: mCount,
        citationCount: cCount,
      };
    }),
  ];

  // Weighted Share of Voice score: mention (1pt) + citation (1.5pt)
  const totalWeightedPoints = rawBrands.reduce(
    (sum, b) => sum + b.mentionCount + b.citationCount * 1.5,
    0
  );

  const brandComparisons: BrandMetricPoint[] = rawBrands.map((b) => {
    const mentionRate =
      measuredCount > 0 ? Math.round((b.mentionCount / measuredCount) * 1000) / 10 : 0;
    const citationRate =
      citationEligibleCount > 0
        ? Math.round((b.citationCount / citationEligibleCount) * 1000) / 10
        : 0;
    const pts = b.mentionCount + b.citationCount * 1.5;
    const shareOfVoice =
      totalWeightedPoints > 0 ? Math.round((pts / totalWeightedPoints) * 1000) / 10 : 0;
    return {
      brandId: b.brandId,
      brandName: b.brandName,
      mentionRate,
      citationRate,
      shareOfVoice,
    };
  });

  const sortedBySov = [...brandComparisons].sort(
    (a, b) => b.shareOfVoice - a.shareOfVoice || b.citationRate - a.citationRate
  );
  const ownIndex = sortedBySov.findIndex((b) => b.brandId === 'own');
  const ownSovRank = ownIndex >= 0 ? ownIndex + 1 : 1;
  const ownSovShare =
    brandComparisons.find((b) => b.brandId === 'own')?.shareOfVoice ?? 0;

  // Compute deltas against previous snapshot (the one before the latest date, or second to last)
  let mentionDelta: number | null = null;
  let citationDelta: number | null = null;
  let positiveDelta: number | null = null;
  let sovRankDelta: number | null = null;

  if (historySnapshots.length >= 2) {
    const prev = historySnapshots[historySnapshots.length - 2];
    mentionDelta = Math.round((ownMentionRate - prev.ownMentionRate) * 10) / 10;
    citationDelta = Math.round((ownCitationRate - prev.ownCitationRate) * 10) / 10;
    positiveDelta = Math.round((ownPositiveRate - prev.ownPositiveRate) * 10) / 10;
    sovRankDelta = prev.ownSovRank - ownSovRank; // positive means improved rank (e.g. #2 -> #1 = +1)
  }

  return {
    measuredCount,
    totalQueries,
    ownMentionRate,
    ownMentionCount,
    ownCitationRate,
    ownCitationCount,
    citationEligibleCount,
    avgCitationRank,
    ownPositiveRate,
    positiveCount,
    neutralCount,
    negativeCount,
    ownSovRank,
    ownSovShare,
    totalTrackedBrands: brandComparisons.length,
    mentionDelta,
    citationDelta,
    positiveDelta,
    sovRankDelta,
    brandComparisons,
  };
}

export function upsertTodaySnapshot(
  existing: HistoricalSnapshot[],
  kpis: DashboardKpis
): HistoricalSnapshot[] {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const dateStr = `${yyyy}-${mm}-${dd}`;
  const label = `${mm}/${dd}`;

  const snapshot: HistoricalSnapshot = {
    date: dateStr,
    label,
    totalQueries: kpis.measuredCount,
    ownMentionRate: kpis.ownMentionRate,
    ownCitationRate: kpis.ownCitationRate,
    ownPositiveRate: kpis.ownPositiveRate,
    ownSovRank: kpis.ownSovRank,
    brands: kpis.brandComparisons,
  };

  const idx = existing.findIndex((s) => s.date === dateStr);
  if (idx >= 0) {
    const copy = [...existing];
    copy[idx] = snapshot;
    return copy;
  }
  return [...existing, snapshot].sort((a, b) => a.date.localeCompare(b.date));
}

export function formatDateTimeJa(iso: string): string {
  try {
    const d = new Date(iso);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${d.getFullYear()}/${m}/${day} ${hh}:${min}`;
  } catch {
    return iso;
  }
}
