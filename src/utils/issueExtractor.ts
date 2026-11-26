import {
  BrandConfig,
  GeoIssue,
  MeasurementRecord,
  TargetQuery,
} from '../types/geo';
import { DashboardKpis } from './analytics';

export function extractCurrentGeoIssues(
  queries: TargetQuery[],
  latestByQueryId: Record<string, MeasurementRecord>,
  brandConfig: BrandConfig,
  kpis: DashboardKpis
): GeoIssue[] {
  const issues: GeoIssue[] = [];
  const measuredEntries = queries
    .map((q) => ({ query: q, record: latestByQueryId[q.id] || null }))
    .filter(
      (entry): entry is { query: TargetQuery; record: MeasurementRecord } =>
        entry.record !== null
    );

  // 1. Queries with no brand mention at all (highest visibility gap)
  for (const { query, record } of measuredEntries) {
    if (!record.ownMentioned) {
      const topComps = record.competitors
        .filter((c) => c.mentioned)
        .map((c) => c.competitorName)
        .slice(0, 3);
      issues.push({
        id: `issue-unmentioned-${query.id}`,
        severity: 'high',
        category: 'ブランド未言及',
        title: `「${query.category}」クエリで${brandConfig.brandName}がAI回答に登場していません`,
        comment:
          topComps.length > 0
            ? `対象クエリ「${query.query}」では競合（${topComps.join('・')}）が紹介されている一方、自社ブランド・車種の言及がありません。該当テーマに沿った特集記事や比較LPの整備が必要です。`
            : `対象クエリ「${query.query}」のAI回答に${brandConfig.brandName}が含まれていません。検索意図に合致する公式コンテンツの拡充を推奨します。`,
        relatedQueryId: query.id,
        relatedQueryText: query.query,
        source: 'auto',
      });
    }
  }

  // 2. Queries where brand is mentioned, but official domain is NOT cited (only for search-grounded runs)
  for (const { query, record } of measuredEntries) {
    if (record.searchGroundingUsed !== false && record.ownMentioned && !record.ownCited) {
      const citedComps = record.competitors
        .filter((c) => c.cited)
        .map((c) => `${c.competitorName}(#${c.citationRank ?? '-'})`);

      issues.push({
        id: `issue-uncited-${query.id}`,
        severity: 'high',
        category: '公式URL未引用',
        title: `ブランド言及はあるが ${brandConfig.domain} の公式引用が未獲得`,
        comment:
          citedComps.length > 0
            ? `「${query.query}」では${brandConfig.brandName}（${record.ownMatchedKeywords.join('・')}）が言及されているものの、出典URLに ${brandConfig.domain} が含まれていません。競合公式（${citedComps.join('、')}）が引用されており、該当モデルのスペック比較・FAQや構造化データの強化が優先課題です。`
            : `「${query.query}」ではブランド言及がある一方、${brandConfig.domain} が一次情報源として引用されていません。公式サイト内の該当ページの見出し構造と一次データ明記の見直しが必要です。`,
        relatedQueryId: query.id,
        relatedQueryText: query.query,
        source: 'auto',
      });
    }
  }

  // 3. Negative or neutral sentiment where competitors outrank citation position
  for (const { query, record } of measuredEntries) {
    if (record.sentiment === 'negative') {
      issues.push({
        id: `issue-negative-${query.id}`,
        severity: 'high',
        category: 'ネガティブ評価',
        title: `「${query.category}」でネガティブ寄りの評価トーンを検出`,
        comment: `「${query.query}」の回答においてネガティブな言及が見られます（判定理由: ${record.sentimentReason}）。誤解や旧仕様に基づく記述がないか一次情報の更新状況を確認してください。`,
        relatedQueryId: query.id,
        relatedQueryText: query.query,
        source: 'auto',
      });
    } else if (
      record.ownCited &&
      record.ownCitationRank !== null &&
      record.ownCitationRank > 1
    ) {
      const betterComp = record.competitors.find(
        (c) =>
          c.cited &&
          c.citationRank !== null &&
          c.citationRank < (record.ownCitationRank ?? 99)
      );
      if (betterComp) {
        issues.push({
          id: `issue-rank-${query.id}`,
          severity: 'medium',
          category: '引用順位改善',
          title: `${betterComp.competitorName}（引用 #${betterComp.citationRank}）に次ぐ引用順位 #${record.ownCitationRank}`,
          comment: `「${query.query}」では推奨度・静粛性評価が高い一方、出典リンクの掲載順位では ${betterComp.competitorName} に先行されています。公式サイトのテーマ特化ページへの内部リンク強化で引用 #1 獲得を狙える状態です。`,
          relatedQueryId: query.id,
          relatedQueryText: query.query,
          source: 'auto',
        });
      }
    } else if (record.sentiment === 'neutral' && record.ownCited) {
      issues.push({
        id: `issue-neutral-${query.id}`,
        severity: 'medium',
        category: '推奨度強化',
        title: `「${query.category}」での言及が客観紹介（ニュートラル）に留まる`,
        comment: `「${query.query}」では選択肢の一つとして中立的に触れられています（${record.sentimentReason}）。他社との明確な優位性（静粛性・保証・リセール等）を公式ページ上で定量データ付きで訴求する余地があります。`,
        relatedQueryId: query.id,
        relatedQueryText: query.query,
        source: 'auto',
      });
    }
  }

  // 4. Unmeasured queries check
  const unmeasured = queries.filter((q) => !latestByQueryId[q.id]);
  if (unmeasured.length > 0) {
    issues.push({
      id: 'issue-unmeasured-queries',
      severity: 'medium',
      category: '計測カバレッジ',
      title: `未計測のターゲットクエリが ${unmeasured.length} 件残っています`,
      comment: `新しく追加されたクエリ（「${unmeasured[0].query}」など）が未計測です。画面右上の「計測を実行」またはクエリ横の「計測」ボタンから最新のAI引用状況を反映してください。`,
      relatedQueryId: unmeasured[0].id,
      relatedQueryText: unmeasured[0].query,
      source: 'auto',
    });
  }

  // 5. Coverage breadth recommendation if query pool is still small
  if (queries.length <= 6 && kpis.measuredCount > 0) {
    issues.push({
      id: 'issue-query-expansion',
      severity: 'low',
      category: '計測設計・拡張',
      title: '購入検討フェーズ・エントリー車種（LBX / UX）のクエリ拡充余地',
      comment: `現在の計測対象は主要${queries.length}クエリ（言及率 ${kpis.ownMentionRate.toFixed(0)}%・引用率 ${kpis.ownCitationRate.toFixed(0)}%）で高水準ですが、コンパクトSUV（LBX/UX）や法人リース・充電インフラ比較などの周辺プロンプトを追加すると、潜在的な取りこぼしをより精密に把握できます。`,
      source: 'auto',
    });
  }

  // Prioritize across severity and issue diversity, capped at 6 items
  const severityWeight: Record<GeoIssue['severity'], number> = {
    high: 0,
    medium: 1,
    low: 2,
  };
  const categoryWeight: Record<string, number> = {
    ブランド未言及: 0,
    公式URL未引用: 1,
    ネガティブ評価: 2,
    計測カバレッジ: 3,
    引用順位改善: 4,
    推奨度強化: 5,
    '計測設計・拡張': 6,
  };

  const sorted = [...issues].sort((a, b) => {
    const sevDiff = severityWeight[a.severity] - severityWeight[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return (categoryWeight[a.category] ?? 9) - (categoryWeight[b.category] ?? 9);
  });

  // Ensure balanced visibility: up to 4 high-priority + up to 2 medium/low if available (max 6 total)
  const highIssues = sorted.filter((i) => i.severity === 'high');
  const otherIssues = sorted.filter((i) => i.severity !== 'high');

  if (highIssues.length > 4 && otherIssues.length > 0) {
    return [...highIssues.slice(0, 4), ...otherIssues.slice(0, 2)].slice(0, 6);
  }

  return sorted.slice(0, 6);
}

export function extractQuerySpecificIssue(
  query: TargetQuery,
  record: MeasurementRecord | null,
  brandConfig: BrandConfig
): string {
  if (!record) {
    return 'このクエリはまだ計測されていません。「最新計測を実行」からGoogle検索グラウンディング付きの引用判定を取得してください。';
  }
  if (!record.ownMentioned) {
    return `${brandConfig.brandName}への言及が検出されませんでした。この検索意図に対応する公式コンテンツ（車種比較・特徴解説）の強化が必要です。`;
  }
  if (record.searchGroundingUsed !== false && !record.ownCited) {
    return `ブランド言及（${record.ownMatchedKeywords.join('・')}）はあるものの、${brandConfig.domain} が引用元URLに含まれていません。競合公式に引用枠を奪われており、FAQ・スペック明記・構造化データの整備が課題です。`;
  }
  if (record.searchGroundingUsed === false) {
    if (record.sentiment === 'negative') {
      return `無料枠モード（検索なし）での実測において、ネガティブ寄りの評価が検出されています（${record.sentimentReason}）。`;
    }
    if (record.sentiment === 'neutral') {
      return `無料枠モード（検索なし）でブランド言及は確認されましたが、推奨トーンはニュートラルです。選ばれる強みの訴求強化が有効です。`;
    }
    return `無料枠モード（検索なし）での実測において、ポジティブな評価・推奨が確認されました。（公式URL引用の計測には検索グラウンディング有効モードが必要です）`;
  }
  if (record.sentiment === 'negative') {
    return `ネガティブ評価が検出されています（${record.sentimentReason}）。該当トピックに関する最新の公式見解や改善点の情報発信を確認してください。`;
  }
  if (record.ownCitationRank !== null && record.ownCitationRank > 1) {
    return `公式URLは引用されていますが、掲載順位は #${record.ownCitationRank} です。比較優位性・一次データの見出し最適化により引用 #1 への引き上げが狙えます。`;
  }
  if (record.sentiment === 'neutral') {
    return `公式URL引用（#${record.ownCitationRank ?? '-'}）は獲得できていますが、推奨トーンはニュートラルです。選ばれる決定打となる強みの訴求強化が有効です。`;
  }
  return `公式URL引用（#${record.ownCitationRank ?? '-'}）・ポジティブ推奨ともに良好な状態です。競合の更新動向を定期計測でモニタリングしてください。`;
}
