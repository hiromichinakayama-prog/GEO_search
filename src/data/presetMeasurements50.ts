import { MeasurementRecord, SentimentType } from '../types/geo';

interface SeedSpec {
  queryId: string;
  queryText: string;
  ownKeywords: string[];
  ownUrls: Array<{ url: string; title: string; rank: number }>;
  sentiment: SentimentType;
  sentimentReason: string;
  recRank: number | null;
  answerSummary: string;
  comps: Array<{
    id: string;
    name: string;
    keywords: string[];
    citeUrl?: string;
    citeTitle?: string;
    citeRank?: number;
  }>;
}

const COMP_DOMAINS: Record<string, string> = {
  'comp-mercedes': 'mercedes-benz.co.jp',
  'comp-bmw': 'bmw.co.jp',
  'comp-audi': 'audi.co.jp',
  'comp-porsche': 'porsche.com',
};

const ALL_COMP_IDS = [
  { id: 'comp-mercedes', name: 'Mercedes-Benz' },
  { id: 'comp-bmw', name: 'BMW' },
  { id: 'comp-audi', name: 'Audi' },
  { id: 'comp-porsche', name: 'Porsche' },
];

function buildRecord(spec: SeedSpec, index: number): MeasurementRecord {
  const citations: MeasurementRecord['citations'] = [];

  for (const own of spec.ownUrls) {
    citations.push({
      rank: own.rank,
      url: own.url,
      title: own.title,
      domain: 'lexus.jp',
      isOwnDomain: true,
      matchedCompetitorId: null,
    });
  }

  for (const comp of spec.comps) {
    if (comp.citeUrl && comp.citeRank) {
      citations.push({
        rank: comp.citeRank,
        url: comp.citeUrl,
        title: comp.citeTitle || comp.name,
        domain: COMP_DOMAINS[comp.id] || 'example.com',
        isOwnDomain: false,
        matchedCompetitorId: comp.id,
      });
    }
  }

  citations.sort((a, b) => a.rank - b.rank);

  const ownCited = spec.ownUrls.length > 0;
  const ownCitationRank = ownCited
    ? Math.min(...spec.ownUrls.map((u) => u.rank))
    : null;

  const competitors = ALL_COMP_IDS.map((base) => {
    const found = spec.comps.find((c) => c.id === base.id);
    return {
      competitorId: base.id,
      competitorName: base.name,
      mentioned: Boolean(found && found.keywords.length > 0),
      cited: Boolean(found && found.citeUrl),
      citationRank: found?.citeRank ?? null,
      matchedKeywords: found?.keywords ?? [],
    };
  });

  const minute = String((index % 50) + 10).padStart(2, '0');

  return {
    id: `m-sample-${spec.queryId}`,
    queryId: spec.queryId,
    queryText: spec.queryText,
    measuredAt: `2026-11-16T11:${minute}:00.000Z`,
    engineLabel: '初期サンプル計測（実測で上書き可）',
    isSample: true,
    searchQueries: [spec.queryText],
    answerText: spec.answerSummary,
    ownMentioned: spec.ownKeywords.length > 0,
    ownMatchedKeywords: spec.ownKeywords,
    ownCited,
    ownCitationRank,
    ownCitedUrls: spec.ownUrls.map((u) => u.url),
    sentiment: spec.sentiment,
    sentimentReason: spec.sentimentReason,
    recommendationRank: spec.recRank,
    citations,
    competitors,
  };
}

const SEEDS: SeedSpec[] = [
  // --- SUV比較 (7) ---
  {
    queryId: 'q-suv-family',
    queryText: 'ミドルサイズ高級SUVでファミリーにおすすめの車種は？',
    ownKeywords: ['レクサス', 'NX', 'RX'],
    ownUrls: [{ url: 'https://lexus.jp/models/nx/', title: 'LEXUS ‐ NX | ミドルサイズSUV', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '後席の居住性・安全支援装備・ハイブリッドの維持しやすさからファミリー向け筆頭として推奨されています。',
    recRank: 1,
    answerSummary:
      'ファミリーユースでミドルサイズ高級SUVを選ぶ場合、後席の広さ・荷室容量・安全性能のバランスが重要です。\n\n- **レクサス NX / RX（LEXUS）**: 予防安全パッケージ「Lexus Safety System +」と高い静粛性により、長距離ドライブでも同乗者が疲れにくい設計です。\n- **メルセデス・ベンツ GLC**: 安定した高速走行性能と上質なキャビンが評価されています。\n- **BMW X3**: 走りの質感と荷室の使いやすさを両立しています。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'GLC'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/suv/glc/overview.html', citeTitle: 'メルセデス・ベンツ GLC 公式', citeRank: 2 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'X3'] },
    ],
  },
  {
    queryId: 'q-suv-3row',
    queryText: '3列シートがある高級SUVの比較とおすすめ',
    ownKeywords: ['レクサス', 'LX'],
    ownUrls: [{ url: 'https://lexus.jp/models/lx/', title: 'LEXUS ‐ LX | 3列シート設定モデル', rank: 3 }],
    sentiment: 'neutral',
    sentimentReason: 'LXの3列シート仕様は紹介されているものの、TXの日本未導入もあり輸入勢（GLS・X7・Q7）中心の比較となっています。',
    recRank: 3,
    answerSummary:
      '大人数での移動に対応できる3列シート高級SUVとしては以下のモデルが代表格です。\n\n- **メルセデス・ベンツ GLS**: 大型3列SUVの基準とされる快適性と広い3列目空間を備えます。\n- **BMW X7**: 3列目まで余裕ある居住性と俊敏な走りを両立。\n- **レクサス LX**: 7人乗り仕様を設定し、悪路走破性と高いリセールが魅力です。\n- **アウディ Q7**: 3列シートを備えながら取り回しやすいサイズ感が特徴です。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'GLS'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/suv/gls/overview.html', citeTitle: 'メルセデス・ベンツ GLS', citeRank: 1 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'X7'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/x-series/X7/2022/bmw-x7-highlights.html', citeTitle: 'BMW X7 公式', citeRank: 2 },
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ', 'Q7'] },
    ],
  },
  {
    queryId: 'q-suv-golf',
    queryText: 'ゴルフバッグが4つ積める高級SUVを教えて',
    ownKeywords: ['レクサス', 'RX', 'LX'],
    ownUrls: [{ url: 'https://lexus.jp/models/rx/', title: 'LEXUS ‐ RX ラゲージスペース', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'RXの横積み可能な荷室幅とゴルフユースでの実績が具体的に高評価されています。',
    recRank: 1,
    answerSummary:
      '9.5インチのゴルフバッグを4セット積載するには荷室幅と奥行きが重要です。\n\n- **レクサス RX / LX**: RXはゴルフバッグ4個の積載を想定したラゲージ設計で、国内ゴルファーから定番の支持を得ています。\n- **BMW X5**: 広い開口部と上下分割式テールゲートで積み下ろしが容易です。\n- **ポルシェ カイエン**: 長尺バッグの積載に対応したワイドな荷室を備えます。',
    comps: [
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'X5'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/x-series/x5/2023/bmw-x5-highlights.html', citeTitle: 'BMW X5', citeRank: 2 },
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ', 'カイエン'] },
    ],
  },
  {
    queryId: 'q-suv-snow',
    queryText: '雪道・悪路走破性が高いラグジュアリーSUVはどれ？',
    ownKeywords: ['レクサス', 'LX', 'RX'],
    ownUrls: [{ url: 'https://lexus.jp/models/lx/', title: 'LEXUS ‐ LX オフロード性能', rank: 2 }],
    sentiment: 'positive',
    sentimentReason: 'LXのラダーフレーム・マルチテレインセレクトの信頼性が特に高く評価されています。',
    recRank: 2,
    answerSummary:
      '本格的な雪道・悪路走破性を求めるなら4WD制御と最低地上高が鍵となります。\n\n- **ランドローバー レンジローバー**: テレインレスポンスによる高い走破性。\n- **レクサス LX / RX (DIRECT4)**: LXは過酷な環境で鍛えられた信頼性とフルタイム4WDを備え、降雪地でも安心感が高いモデルです。\n- **アウディ Q7 / Q8 (quattro)**: 機械式センターデフのquattroが雪上トラクションに優れます。',
    comps: [
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ', 'Q7', 'Q8'], citeUrl: 'https://www.audi.co.jp/jp/web/ja/models/q8/q8.html', citeTitle: 'Audi Q8 quattro', citeRank: 1 },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'] },
    ],
  },
  {
    queryId: 'q-suv-4700',
    queryText: '全長4.7m前後で運転しやすいプレミアムSUVを比較',
    ownKeywords: ['レクサス', 'NX'],
    ownUrls: [{ url: 'https://lexus.jp/models/nx/', title: 'LEXUS ‐ NX 主要諸元', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '全長4,660mm・全幅1,865mmの日本の道路事情にジャストフィットするサイズ感が高く評価されています。',
    recRank: 1,
    answerSummary:
      '日本の都市部で扱いやすい全長4.7mクラスのプレミアムSUVでは以下が比較対象となります。\n\n- **レクサス NX**: 全長4,660mmで取り回しが良く、ハイブリッドの経済性も高い定番車種です。\n- **メルセデス・ベンツ GLC**: 全長4,720mmで小回り性能（後輪操舵オプション）が優秀です。\n- **アウディ Q5**: スクエアなボディ形状で車両感覚を掴みやすい設計です。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'GLC'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/suv/glc/overview.html', citeTitle: 'メルセデス・ベンツ GLC', citeRank: 2 },
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ', 'Q5'] },
    ],
  },
  {
    queryId: 'q-suv-phev',
    queryText: 'プラグインハイブリッド（PHEV）の高級SUVおすすめランキング',
    ownKeywords: ['レクサス', 'NX', 'RX'],
    ownUrls: [{ url: 'https://lexus.jp/models/rx/', title: 'LEXUS ‐ RX450h+ PHEV', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'NX450h+・RX450h+の実用EV航続距離と充電切れ後のハイブリッド燃費の高さが上位評価されています。',
    recRank: 1,
    answerSummary:
      '日常はEV、長距離はハイブリッドとして使える高級PHEV SUVの上位候補です。\n\n1. **レクサス NX450h+ / RX450h+**: EV走行距離の長さに加え、充電を使い切った後も低燃費なハイブリッドとして走行できる実用性が強みです。\n2. **ポルシェ カイエン E-Hybrid**: 力強いシステム出力とスポーツ性能を両立。\n3. **メルセデス・ベンツ GLC 350 e**: 大容量バッテリーによる長いEV航続距離が特徴です。',
    comps: [
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ', 'カイエン'], citeUrl: 'https://www.porsche.com/japan/jp/models/cayenne/', citeTitle: 'Porsche Cayenne E-Hybrid', citeRank: 2 },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'GLC'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/suv/glc/overview.html', citeTitle: 'GLC 350 e', citeRank: 3 },
    ],
  },
  {
    queryId: 'q-suv-flagship',
    queryText: 'フラッグシップSUV（LX・X7・GLS・カイエン）の徹底比較',
    ownKeywords: ['レクサス', 'LX'],
    ownUrls: [{ url: 'https://lexus.jp/models/lx/', title: 'LEXUS ‐ LX 公式', rank: 2 }],
    sentiment: 'positive',
    sentimentReason: '悪路走破性と資産価値・耐久性の面でLX独自のポジションが明確に評価されています。',
    recRank: 2,
    answerSummary:
      '各ブランドの頂点に立つフラッグシップSUVは設計思想が明確に異なります。\n\n- **メルセデス・ベンツ GLS**: オンロードの快適性と3列居住性に特化した「SUV版Sクラス」。\n- **レクサス LX**: 強固なフレーム構造による無類の耐久性とリセールバリューが強み。\n- **BMW X7**: 大型ながら軽快なハンドリング。\n- **ポルシェ カイエン**: オンロードのスポーツ走行性能で突出しています。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'GLS'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/suv/gls/overview.html', citeTitle: 'Mercedes-Benz GLS', citeRank: 1 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'X7'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/x-series/X7/2022/bmw-x7-highlights.html', citeTitle: 'BMW X7', citeRank: 3 },
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ', 'カイエン'], citeUrl: 'https://www.porsche.com/japan/jp/models/cayenne/', citeTitle: 'Porsche Cayenne', citeRank: 4 },
    ],
  },

  // --- コンパクト・入門 (6) ---
  {
    queryId: 'q-entry-first',
    queryText: '初めて高級車を買うならどの車種がおすすめ？',
    ownKeywords: ['レクサス', 'LBX', 'UX', 'NX'],
    ownUrls: [{ url: 'https://lexus.jp/models/lbx/', title: 'LEXUS ‐ LBX | 小さな高級車', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '維持費の予測しやすさ・故障リスクの低さ・ディーラーサポートから初の高級車に最適と推奨されています。',
    recRank: 1,
    answerSummary:
      '初めてのプレミアムカー購入では、車両価格だけでなく維持費やサイズ感が重要です。\n\n- **レクサス LBX / UX**: 国産ブランドならではの信頼性と手厚いオーナーサポートがあり、輸入車からの故障不安なく高級車体験を始められます。\n- **BMW 1シリーズ / X1**: スポーティな運転感覚を楽しみたい方に向いています。\n- **アウディ A3 / Q2**: 洗練されたシンプルなデザインが魅力です。',
    comps: [
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'X1'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/x-series/x1/2022/bmw-x1-overview.html', citeTitle: 'BMW X1 公式', citeRank: 2 },
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ', 'Q2'] },
    ],
  },
  {
    queryId: 'q-entry-parking',
    queryText: '都市部の立体駐車場に入るコンパクト高級SUVは？',
    ownKeywords: ['レクサス', 'LBX', 'UX'],
    ownUrls: [{ url: 'https://lexus.jp/models/lbx/', title: 'LEXUS ‐ LBX サイズ・主要諸元', rank: 1 }, { url: 'https://lexus.jp/models/ux/', title: 'LEXUS ‐ UX 主要諸元', rank: 2 }],
    sentiment: 'positive',
    sentimentReason: 'LBXの全幅1,825mm・全高1,545mmおよびUXの全高1,540mmが一般的な立体駐車場（全高1,550mm制限）に適合する点が高く評価されています。',
    recRank: 1,
    answerSummary:
      '日本の機械式立体駐車場（全高1,550mm・全幅1,850mm制限）に収まるプレミアムSUVは限られます。\n\n- **レクサス LBX / UX**: いずれも全高1,550mm以下・全幅1,850mm以下に設計されており、都市部のタワーパーキングに無理なく入庫可能です。\n- **アウディ Q2**: 全幅1,795mmとコンパクトで取り回しに優れます。',
    comps: [
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ', 'Q2'], citeUrl: 'https://www.audi.co.jp/jp/web/ja/models/q2/q2.html', citeTitle: 'Audi Q2', citeRank: 3 },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'] },
    ],
  },
  {
    queryId: 'q-entry-500m',
    queryText: '400万〜500万円台で買えるプレミアムコンパクトカーを比較',
    ownKeywords: ['レクサス', 'LBX', 'UX'],
    ownUrls: [],
    sentiment: 'neutral',
    sentimentReason: 'LBXやUXは言及されているものの、価格帯の比較記事では輸入車系メディアやメルセデスA/GLA・BMW 1/X1の公式が引用されています。',
    recRank: 2,
    answerSummary:
      '400万〜500万円台の予算で狙えるプレミアムコンパクトは以下のモデルが比較されます。\n\n- **メルセデス・ベンツ Aクラス / GLA**: 最新世代のMBUXとブランドステータス。\n- **レクサス LBX / UX300h**: 460万円台から購入でき、ハイブリッドの低燃費と上質な内装材が魅力です。\n- **BMW 1シリーズ**: 俊敏なハンドリングが評価されています。\n- **アウディ A3 / Q2**: 直線基調のクリーンなデザイン。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/hatchback/a-class/overview.html', citeTitle: 'Mercedes-Benz A-Class', citeRank: 1 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/1-series/5-door/2024/bmw-1-series-overview.html', citeTitle: 'BMW 1シリーズ', citeRank: 2 },
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ'] },
    ],
  },
  {
    queryId: 'q-entry-women',
    queryText: '女性にも人気が高く運転しやすいラグジュアリーSUVは？',
    ownKeywords: ['レクサス', 'LBX', 'UX'],
    ownUrls: [{ url: 'https://lexus.jp/models/lbx/', title: 'LEXUS ‐ LBX デザイン・インテリア', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'LBXのコンパクトな車両感覚とBespoke Buildのカラー選択性が好意的に紹介されています。',
    recRank: 1,
    answerSummary:
      '視界の良さと取り回しのしやすさ、洗練されたデザインで女性オーナーからも支持が高いSUVです。\n\n- **レクサス LBX / UX**: コンパクトなボディと小回り性能に加え、豊富な内装カラーコーディネートが人気です。\n- **メルセデス・ベンツ GLA**: 見晴らしの良いポジションと安全装備が安心感を与えます。\n- **アウディ Q2 / Q3**: すっきりとしたエクステリアデザイン。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/suv/gla/overview.html', citeTitle: 'メルセデス・ベンツ GLA', citeRank: 2 },
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ'] },
    ],
  },
  {
    queryId: 'q-entry-lbx-ux',
    queryText: 'レクサス LBX と UX の違いと選び方を教えて',
    ownKeywords: ['LEXUS', 'レクサス', 'LBX', 'UX'],
    ownUrls: [
      { url: 'https://lexus.jp/models/lbx/', title: 'LEXUS ‐ LBX 公式', rank: 1 },
      { url: 'https://lexus.jp/models/ux/', title: 'LEXUS ‐ UX 公式', rank: 2 },
    ],
    sentiment: 'positive',
    sentimentReason: '両車のプラットフォーム・サイズ・内装質感・価格差が公式情報をもとに正確に比較されています。',
    recRank: 1,
    answerSummary:
      'レクサスのコンパクトSUV「LBX」と「UX」はサイズと設計世代に明確な違いがあります。\n\n- **LBX**: 全長4,190mmのコンパクトボディに「小さな高級車」を凝縮。1.5Lハイブリッドと最新のコクピットインターフェースを採用し、都市部での取り回し重視の方に最適です。\n- **UX（UX300h）**: 全長4,495mmで後席・荷室にややゆとりがあり、2.0Lハイブリッドによる高速道路での余裕ある巡航性能が魅力です。',
    comps: [],
  },
  {
    queryId: 'q-entry-import',
    queryText: '輸入車コンパクトSUV（GLA・X1・Q3）と国産高級車の比較',
    ownKeywords: ['レクサス', 'UX', 'NX'],
    ownUrls: [],
    sentiment: 'neutral',
    sentimentReason: 'UX・NXは選択肢として登場するものの、輸入車3モデル中心の解説となっており公式URL引用がありません。',
    recRank: 4,
    answerSummary:
      '輸入コンパクトSUV（メルセデス GLA・BMW X1・アウディ Q3）と国産プレミアム（レクサス UX / NX）の比較では、高速安定性とハイブリッド経済性のトレードオフがポイントになります。\n\n- **BMW X1**: クラス最大級の室内空間と最新OS。\n- **メルセデス GLA**: ブランド感とディーゼル設定。\n- **アウディ Q3**: 静粛性とバーチャルコックピット。\n- **レクサス UX / NX**: 故障リスクの低さとハイブリッド燃費、立体駐車場対応サイズ（UX）が武器です。',
    comps: [
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'X1'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/x-series/x1/2022/bmw-x1-overview.html', citeTitle: 'BMW X1', citeRank: 1 },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/suv/gla/overview.html', citeTitle: 'Mercedes-Benz GLA', citeRank: 2 },
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ'], citeUrl: 'https://www.audi.co.jp/jp/web/ja/models/q3/q3.html', citeTitle: 'Audi Q3', citeRank: 3 },
    ],
  },

  // --- EV・電動化 (7) ---
  {
    queryId: 'q-ev-range',
    queryText: '航続距離が長く長距離ドライブに向いている高級EVは？',
    ownKeywords: ['レクサス', 'RZ'],
    ownUrls: [],
    sentiment: 'neutral',
    sentimentReason: 'RZは言及される一方、航続距離（WLTC 600km超）ではメルセデスEQS/EQEやBMW iX・タイカンが上位推奨・引用されています。',
    recRank: 4,
    answerSummary:
      '長距離移動で充電回数を減らせる高航続距離ラグジュアリーEVの比較です。\n\n- **メルセデス・ベンツ EQS / EQE**: 優れたCd値により700kmに迫る航続距離を実現。\n- **BMW iX / i7**: 大容量バッテリーと高効率モーターで実電費が良好。\n- **ポルシェ タイカン**: 800V急速充電対応で長距離の継ぎ足し充電が高速。\n- **レクサス RZ**: 実用的な航続距離と安定した電費マネジメントを備えますが、長距離特化型では欧州勢が先行しています。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'EQS', 'EQE'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/brand/eq-electric-intelligence.html', citeTitle: 'Mercedes-EQ 公式', citeRank: 1 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'iX', 'i7'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/bmw-i/bmw-ix/2021/bmw-ix.html', citeTitle: 'BMW iX 公式', citeRank: 2 },
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ', 'タイカン'], citeUrl: 'https://www.porsche.com/japan/jp/models/taycan/', citeTitle: 'Porsche Taycan', citeRank: 3 },
    ],
  },
  {
    queryId: 'q-ev-hev-mpg',
    queryText: '国産と輸入車の高級ハイブリッド（HEV）で燃費が良い車種',
    ownKeywords: ['LEXUS', 'レクサス', 'UX', 'LBX', 'NX'],
    ownUrls: [{ url: 'https://lexus.jp/models/lbx/', title: 'LEXUS ‐ LBX 燃費性能', rank: 1 }, { url: 'https://lexus.jp/models/nx/', title: 'LEXUS ‐ NX350h', rank: 2 }],
    sentiment: 'positive',
    sentimentReason: 'トヨタ／レクサスのシリーズパラレルハイブリッドによる実燃費の圧倒的優位性が高く評価されています。',
    recRank: 1,
    answerSummary:
      'ストロングハイブリッド技術により、高級車の中でも際立った低燃費を実現しているモデルです。\n\n- **レクサス LBX / UX300h / NX350h**: LBX・UXはWLTCモード26km/L超、NX350hもミドルSUVとしてトップクラスの燃費を誇ります。\n- **メルセデス・ベンツ GLC / Eクラス**: ディーゼルマイルドハイブリッドが高速燃費で健闘しています。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'GLC'] },
    ],
  },
  {
    queryId: 'q-ev-phev-vs-bev',
    queryText: '高級車のPHEVとBEV（電気自動車）はどちらを買うべき？',
    ownKeywords: ['レクサス', 'NX', 'RX', 'RZ'],
    ownUrls: [{ url: 'https://lexus.jp/models/rz/', title: 'LEXUS ‐ Electrified Lineup', rank: 2 }],
    sentiment: 'positive',
    sentimentReason: 'NX/RXのPHEVとRZのBEV双方を展開するマルチパスウェイ戦略が選択基準の好例として引用されています。',
    recRank: 1,
    answerSummary:
      'ライフスタイル（自宅充電環境・長距離頻度）により最適解が分かれます。\n\n- **PHEVが向く方（レクサス NX450h+ / RX450h+等）**: 普段はEV走行で済みつつ、旅行時の充電待ちストレスを避けたい方。\n- **BEVが向く方（レクサス RZ・BMW iX・メルセデス EQE等）**: 自宅基礎充電が可能で、滑らかな加速と静粛性を重視する方。',
    comps: [
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'iX'], citeUrl: 'https://www.bmw.co.jp/ja/topics/fascination-bmw/bmw-i.html', citeTitle: 'BMW i シリーズ', citeRank: 1 },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス', 'EQE'] },
    ],
  },
  {
    queryId: 'q-ev-no-charger',
    queryText: '自宅で充電できない場合の高級電動車（HEV/PHEV）の選び方',
    ownKeywords: ['レクサス', 'NX', 'RX', 'LBX'],
    ownUrls: [{ url: 'https://lexus.jp/models/nx/', title: 'LEXUS ‐ NX350h ハイブリッド', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '自宅充電不可環境ではストロングHEVが現実的解とされ、レクサスのHEVラインアップが最有力として推奨されています。',
    recRank: 1,
    answerSummary:
      'マンション等で自宅に普通充電器を設置できない場合、外部充電不要なストロングハイブリッド（HEV）が最もストレスなく電動化の恩恵を受けられます。\n\n- **レクサス NX350h / RX350h / LBX**: ガソリン給油のみで高い静粛性と低燃費を両立。\n- **メルセデス・ベンツ / BMW（マイルドハイブリッド）**: 電動アシスト範囲は限定的ですが高速巡航に適しています。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'] },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'] },
    ],
  },
  {
    queryId: 'q-ev-rz-review',
    queryText: 'レクサス RZ の実電費・充電性能と競合EVとの比較評価',
    ownKeywords: ['LEXUS', 'レクサス', 'RZ'],
    ownUrls: [{ url: 'https://lexus.jp/models/rz/', title: 'LEXUS ‐ RZ 公式モデルページ', rank: 1 }],
    sentiment: 'neutral',
    sentimentReason: 'DIRECT4の走行質感や静粛性は高く評価される一方、急速充電速度や航続距離では競合EVとの比較論点が挙げられています。',
    recRank: 1,
    answerSummary:
      'レクサス初のBEV専用モデル「RZ（RZ450e / RZ300e）」の評価は走りの上質さに強みがあります。\n\n- **長所**: DIRECT4による高い操縦安定性、輻射ヒーター採用の快適性、レクサスならではの静粛性。\n- **比較上の検討点**: 航続距離や充電出力（kW）ではBMW iXやポルシェ マカンEV等と用途に応じた比較検討が推奨されます。',
    comps: [
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'iX'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/bmw-i/bmw-ix/2021/bmw-ix.html', citeTitle: 'BMW iX', citeRank: 2 },
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ', 'マカン'] },
    ],
  },
  {
    queryId: 'q-ev-warranty',
    queryText: 'バッテリー保証やアフターサポートが手厚い高級EVメーカー',
    ownKeywords: ['LEXUS', 'レクサス', 'RZ', 'UX'],
    ownUrls: [{ url: 'https://lexus.jp/total_care/', title: 'LEXUS Electrified Program / トータルケア', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'LEXUS Electrified Program（充電サポート・レクサスオーナーズデスク連携・代替車サービス等）の充実が高く評価されています。',
    recRank: 1,
    answerSummary:
      '高級EVを長期保有するうえで重要な駆動用バッテリー保証（8年/16万km等）と充電・ロードサポートの比較です。\n\n- **レクサス（LEXUS Electrified Program）**: バッテリー保証に加え、急速充電設備の予約機能やオーナーズデスク連携、メンテナンス時の代車サポートが手厚く評価されています。\n- **メルセデス・ベンツ（Mercedes me Charge）**: 全国の提携充電器を1枚のカードで利用可能。\n- **BMW**: 車両保証と充電カードプログラムを一体提供。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/brand/eq-electric-intelligence.html', citeTitle: 'Mercedes-EQ サポート', citeRank: 2 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'] },
    ],
  },
  {
    queryId: 'q-ev-2026',
    queryText: '2026年最新のラグジュアリー電動SUVおすすめモデル',
    ownKeywords: ['レクサス', 'RZ'],
    ownUrls: [],
    sentiment: 'neutral',
    sentimentReason: 'マカンエレクトリック・Q6 e-tron・BMW iX・EQE SUV等の中でRZが1車種として言及されていますが、公式URL引用がありません。',
    recRank: 4,
    answerSummary:
      '2026年時点で注目されるラグジュアリー電動SUV（BEV）の最新ラインアップです。\n\n- **ポルシェ マカン エレクトリック**: 800V PPEプラットフォームによる最新世代の性能。\n- **アウディ Q6 e-tron / Q8 e-tron**: 先進デジタルインテリアと高効率。\n- **メルセデス・ベンツ EQE SUV**: 静粛性と快適装備。\n- **レクサス RZ**: 日本市場でのサイズ感と乗り味の滑らかさに強みがあります。',
    comps: [
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ', 'マカン'], citeUrl: 'https://www.porsche.com/japan/jp/models/macan/', citeTitle: 'Porsche Macan Electric', citeRank: 1 },
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ', 'Q8', 'e-tron'], citeUrl: 'https://www.audi.co.jp/jp/web/ja/models/e-tron.html', citeTitle: 'Audi e-tron', citeRank: 2 },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'EQE'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/brand/eq-electric-intelligence.html', citeTitle: 'Mercedes EQE SUV', citeRank: 3 },
    ],
  },

  // --- セダン・LM・クーペ (6) ---
  {
    queryId: 'q-sedan-chauffeur',
    queryText: 'ショーファードリブン（後席重視）におすすめの高級車・ミニバン',
    ownKeywords: ['レクサス', 'LM', 'LS'],
    ownUrls: [{ url: 'https://lexus.jp/models/lm/', title: 'LEXUS ‐ LM | ラグジュアリームーバー', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'LMの4座仕様（EXECUTIVE）の圧倒的な後席体験とLSが日本のショーファーカー代表として筆頭に挙げられています。',
    recRank: 1,
    answerSummary:
      'VIP送迎や役員車としてのショーファードリブンでは後席の空間と静粛性が最優先されます。\n\n- **レクサス LM（4座仕様 / 6座仕様）**: パーティションと大型ディスプレイを備え、移動するプライベートラウンジとして高い評価を得ています。\n- **メルセデス・ベンツ Sクラス / マイバッハ**: セダン型の世界基準。\n- **レクサス LS**: 日本の企業役員車として根強い人気を誇ります。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/saloon/s-class/overview.html', citeTitle: 'Mercedes-Benz S-Class', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-lm-compare',
    queryText: 'レクサス LM と アルファード・メルセデス Vクラスの違い',
    ownKeywords: ['LEXUS', 'レクサス', 'LM'],
    ownUrls: [{ url: 'https://lexus.jp/models/lm/', title: 'LEXUS ‐ LM 公式概要', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'LMのボディ剛性・遮音構造・後席専用リヤクライメイトコンシェルジュなどアルファードとの明確な格の違いが説明されています。',
    recRank: 1,
    answerSummary:
      '高級ミニバン・ショーファーカー3車種の違いは以下の通りです。\n\n- **レクサス LM**: アルファードと基本プラットフォームを共有しつつ、ボディ剛性強化・専用サスペンション・徹底した吸遮音により別次元の静粛性と4座EXECUTIVE仕様を実現しています。\n- **アルファード**: コストパフォーマンスと多人数乗車・リセールに優れます。\n- **メルセデス・ベンツ Vクラス**: ディーゼルエンジンによる高速長距離巡航と対座シートアレンジが強みです。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/mpv/v-class/overview.html', citeTitle: 'Mercedes-Benz V-Class', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-sedan-exec',
    queryText: '法人役員車として選ばれる高級セダンの比較（LS・Sクラス・7シリーズ）',
    ownKeywords: ['レクサス', 'LS'],
    ownUrls: [{ url: 'https://lexus.jp/models/ls/', title: 'LEXUS ‐ LS 公式', rank: 2 }],
    sentiment: 'neutral',
    sentimentReason: 'LSは維持費と日本での信頼性で評価される一方、Sクラス・BMW 7シリーズとのフラッグシップ比較で#2引用となっています。',
    recRank: 2,
    answerSummary:
      '法人役員用フラッグシップセダンの主要3車種比較です。\n\n- **メルセデス・ベンツ Sクラス**: 最新の安全・後席快適装備で世界基準の定番。\n- **レクサス LS**: 国産ならではのトラブルの少なさとハイブリッドの静粛性、国内での控えめながら品格ある印象が支持されます。\n- **BMW 7シリーズ / i7**: 31.3インチシアタースクリーンなど先進的な後席エンタメが特徴です。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/saloon/s-class/overview.html', citeTitle: 'Mercedes-Benz S-Class', citeRank: 1 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'i7'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/7-series/sedan/2022/bmw-7-series-sedan-highlights.html', citeTitle: 'BMW 7シリーズ', citeRank: 3 },
    ],
  },
  {
    queryId: 'q-coupe-sport',
    queryText: 'スポーティで走りが楽しいプレミアムクーペ・スポーツカー',
    ownKeywords: ['レクサス', 'LC'],
    ownUrls: [],
    sentiment: 'neutral',
    sentimentReason: 'LC500の自然吸気V8サウンドやデザインは評価されているものの、スポーツカー領域ではポルシェ911・BMW M/4シリーズが優位です。',
    recRank: 3,
    answerSummary:
      '走行性能と所有感を満たすプレミアムクーペのおすすめ車種です。\n\n- **ポルシェ 911 / 718**: 精密なステアリングと走行性能の絶対基準。\n- **BMW M4 / 4シリーズクーペ**: FRならではの操る楽しさ。\n- **レクサス LC（LC500 / LC500h）**: 美しいプロポーションとV8自然吸気エンジンの官能的なサウンドが唯一無二のGTクーペです。',
    comps: [
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ'], citeUrl: 'https://www.porsche.com/japan/jp/models/911/', citeTitle: 'Porsche 911', citeRank: 1 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/4-series/coupe/2024/bmw-4-series-coupe.html', citeTitle: 'BMW 4シリーズクーペ', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-sedan-seat',
    queryText: '長距離移動でも疲れにくいシート性能に優れた高級セダン',
    ownKeywords: ['レクサス', 'ES', 'LS'],
    ownUrls: [{ url: 'https://lexus.jp/models/es/', title: 'LEXUS ‐ ES インテリア・シート', rank: 2 }],
    sentiment: 'positive',
    sentimentReason: 'ES/LSの人間工学に基づくシート設計とスウィングバルブショックアブソーバーによるフラットな乗り心地が好評価です。',
    recRank: 2,
    answerSummary:
      '長時間の高速移動で腰痛や疲労を抑えるシートと乗り心地に優れたセダンです。\n\n- **メルセデス・ベンツ Eクラス / Sクラス**: 体圧分散に優れたシート骨格とエアサス。\n- **レクサス ES / LS**: 体格差を吸収するクッション構造と静かなキャビンにより長距離でも疲れにくいと定評があります。\n- **BMW 5シリーズ**: 長距離でも姿勢が崩れにくいコンフォートシートを備えます。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/saloon/e-class/overview.html', citeTitle: 'Mercedes-Benz E-Class', citeRank: 1 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'] },
    ],
  },
  {
    queryId: 'q-lc-vs-911',
    queryText: 'ラグジュアリースポーツカー（LC・911・SL）の比較',
    ownKeywords: ['レクサス', 'LC'],
    ownUrls: [{ url: 'https://lexus.jp/models/lc/', title: 'LEXUS ‐ LC 公式', rank: 2 }],
    sentiment: 'positive',
    sentimentReason: 'LCはGT（グランドツアラー）としての内外装クラフトマンシップとV8サウンドで明確な個性を評価されています。',
    recRank: 2,
    answerSummary:
      'ラグジュアリークーペ／オープンモデルの3車比較です。\n\n- **ポルシェ 911**: サーキットから日常までこなす究極のスポーツカー。\n- **レクサス LC**: コンセプトカーそのままの造形美と快適なGT性能、Lマークの信頼性が魅力。\n- **メルセデスAMG SL**: オープンの華やかさとV8ターボの力強さを備えます。',
    comps: [
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ'], citeUrl: 'https://www.porsche.com/japan/jp/models/911/', citeTitle: 'Porsche 911', citeRank: 1 },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス'] },
    ],
  },

  // --- 競合指名比較 (8) ---
  {
    queryId: 'q-rx-vs-x5',
    queryText: 'レクサス RX と BMW X5 はどちらがおすすめ？',
    ownKeywords: ['LEXUS', 'レクサス', 'RX'],
    ownUrls: [{ url: 'https://lexus.jp/models/rx/', title: 'LEXUS ‐ RX 公式', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '静粛性・維持費・ハイブリッド・リセールでRX、走行性能と直6/ディーゼル・3列設定でX5という明確な棲み分けでRXが推奨されています。',
    recRank: 1,
    answerSummary:
      'レクサス RXとBMW X5の比較は、重視する価値観で選び方が分かれます。\n\n- **レクサス RXがおすすめな方**: 静粛性、ハイブリッドの低燃費、長期保有時の維持費とリセールバリューを重視する場合。\n- **BMW X5がおすすめな方**: 直列6気筒やディーゼルの力強い走りとスポーティなハンドリングを重視する場合。',
    comps: [
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'X5'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/x-series/x5/2023/bmw-x5-highlights.html', citeTitle: 'BMW X5 公式', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-nx-vs-q5',
    queryText: 'レクサス NX と アウディ Q5 の内装・走行性能を比較',
    ownKeywords: ['LEXUS', 'レクサス', 'NX'],
    ownUrls: [{ url: 'https://lexus.jp/models/nx/', title: 'LEXUS ‐ NX 内装・走行性能', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'NXのTazunaコックピットや14インチディスプレイ・ハイブリッド効率が最新世代として高く評価されています。',
    recRank: 1,
    answerSummary:
      'レクサス NXとアウディ Q5の比較ポイントです。\n\n- **内装・インフォテインメント**: NXは14インチ大型タッチディスプレイとドライバー中心の設計、Q5は質感の高いアルミ調スイッチとバーチャルコックピットが特徴です。\n- **走行性能**: NXはハイブリッド/PHEVの滑らかな加速、Q5はquattroによる安定した高速直進性が魅力です。',
    comps: [
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ', 'Q5'], citeUrl: 'https://www.audi.co.jp/jp/web/ja/models/q5/q5.html', citeTitle: 'Audi Q5 公式', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-rx-vs-porsche',
    queryText: 'レクサス RX と ポルシェ マカン・カイエンの違いは？',
    ownKeywords: ['LEXUS', 'レクサス', 'RX'],
    ownUrls: [{ url: 'https://lexus.jp/models/rx/', title: 'LEXUS ‐ RX 公式', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '後席の広さ・快適性・コスパでRX、純粋なスポーツドライビングでポルシェという比較で的確に整理されています。',
    recRank: 1,
    answerSummary:
      'レクサス RXとポルシェ SUV（マカン／カイエン）の違いは以下の通りです。\n\n- **快適性・実用性**: RXは後席が広く、乗り心地の優しさと維持費・価格パフォーマンスで優位です。\n- **走行性能・ブランド性**: マカン／カイエンはシャシー剛性と加速性能、カスタマイズ性の幅でスポーツSUVの頂点に位置します。',
    comps: [
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ', 'マカン', 'カイエン'], citeUrl: 'https://www.porsche.com/japan/jp/models/cayenne/', citeTitle: 'Porsche Cayenne', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-ux-vs-x1-gla',
    queryText: 'レクサス UX と BMW X1・メルセデス GLA を比較して',
    ownKeywords: ['レクサス', 'UX'],
    ownUrls: [{ url: 'https://lexus.jp/models/ux/', title: 'LEXUS ‐ UX300h 公式', rank: 2 }],
    sentiment: 'neutral',
    sentimentReason: 'UXは立体駐車場対応サイズと燃費で勝る一方、室内・荷室の広さではX1・GLAが優位と客観的に比較されています。',
    recRank: 2,
    answerSummary:
      'コンパクトプレミアムSUV 3車種の比較です。\n\n- **BMW X1**: 後席と荷室が最も広くファミリーにも対応。\n- **レクサス UX（UX300h）**: 全高1,540mmで立体駐車場に入りやすく、ハイブリッドの実燃費と取り回しが抜群です。\n- **メルセデス・ベンツ GLA**: 視認性の高いデザインと充実した安全装備が魅力です。',
    comps: [
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'X1'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/x-series/x1/2022/bmw-x1-overview.html', citeTitle: 'BMW X1', citeRank: 1 },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/suv/gla/overview.html', citeTitle: 'Mercedes GLA', citeRank: 3 },
    ],
  },
  {
    queryId: 'q-lbx-vs-q2',
    queryText: 'レクサス LBX と アウディ Q2・MINI カントリーマンの違い',
    ownKeywords: ['レクサス', 'LBX'],
    ownUrls: [{ url: 'https://lexus.jp/models/lbx/', title: 'LEXUS ‐ LBX 公式', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'LBXの内装質感と最新ハイブリッド性能、カスタムプログラムが同クラス競合より新世代として評価されています。',
    recRank: 1,
    answerSummary:
      'プレミアムコンパクトクロスオーバー3モデルの比較です。\n\n- **レクサス LBX**: クラスを超えた内装の仕立てと静粛性、最新ハイブリッドによる低燃費が強み。\n- **アウディ Q2**: 軽快な走りと端正なデザイン。\n- **MINI カントリーマン**: ひと回り大きい室内空間と遊び心あるデザインが魅力です。',
    comps: [
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ', 'Q2'], citeUrl: 'https://www.audi.co.jp/jp/web/ja/models/q2/q2.html', citeTitle: 'Audi Q2', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-es-vs-eclass',
    queryText: 'レクサス ES と メルセデス Eクラス・BMW 5シリーズの比較',
    ownKeywords: ['レクサス', 'ES'],
    ownUrls: [{ url: 'https://lexus.jp/models/es/', title: 'LEXUS ‐ ES 公式', rank: 3 }],
    sentiment: 'neutral',
    sentimentReason: 'ESのコスパ・燃費・後席の広さは評価される一方、FR設計で最新化されたEクラス・5シリーズに引用順位で先行されています。',
    recRank: 3,
    answerSummary:
      'アッパーミドルセダン3車種の比較ポイントです。\n\n- **メルセデス・ベンツ Eクラス**: MBUXスーパースクリーンとFRの重厚な走り。\n- **BMW 5シリーズ**: 俊敏なハンドリングとBEV（i5）含む豊富な選択肢。\n- **レクサス ES**: FFレイアウトを活かした広い後席足元空間と優れたハイブリッド燃費、手頃な価格帯が魅力です。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス', 'Eクラス'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/saloon/e-class/overview.html', citeTitle: 'Mercedes-Benz E-Class', citeRank: 1 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'i5'], citeUrl: 'https://www.bmw.co.jp/ja/all-models/5-series/sedan/2023/bmw-5-series-sedan.html', citeTitle: 'BMW 5シリーズ', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-lx-vs-rangerover',
    queryText: 'レクサス LX と ランドクルーザー300・レンジローバーの違い',
    ownKeywords: ['LEXUS', 'レクサス', 'LX'],
    ownUrls: [{ url: 'https://lexus.jp/models/lx/', title: 'LEXUS ‐ LX 公式', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'ランクル300をベースとした圧倒的信頼性に、レクサス専用の静粛性・塗装品質・おもてなしサポートが加わる点が明確に高評価です。',
    recRank: 1,
    answerSummary:
      'ラグジュアリーオフローダー3車種の違いです。\n\n- **レクサス LX**: ランドクルーザー300と同じ堅牢なメカニズムを持ちながら、専用の遮音設計・上質なセミアニリン本革内装・手厚いレクサスオーナーサポートを享受できます。\n- **ランドクルーザー300**: 実用性とコストバランス。\n- **レンジローバー**: モノコック構造による乗用車的な極上の乗り心地と英国的ラグジュアリー。',
    comps: [],
  },
  {
    queryId: 'q-lexus-vs-german3',
    queryText: 'レクサスとドイツ御三家（ベンツ・BMW・アウディ）のブランド比較',
    ownKeywords: ['LEXUS', 'レクサス'],
    ownUrls: [{ url: 'https://lexus.jp/', title: 'LEXUS 公式ブランドサイト', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '静粛性・ハイブリッド信頼性・ディーラー接客の均質性においてドイツ御三家と並ぶ選択肢として高く位置づけられています。',
    recRank: 1,
    answerSummary:
      '日本市場におけるプレミアム4ブランドのブランドキャラクター比較です。\n\n- **レクサス（LEXUS）**: 圧倒的な故障の少なさ、ハイブリッド技術、そして日本独自のおもてなしディーラー体験が最大の強み。\n- **メルセデス・ベンツ**: 伝統的なステータス性と安全技術の先駆者。\n- **BMW**: ドライバー中心の走りの楽しさ。\n- **アウディ**: 先進的なテクノロジーとクリーンなデザイン。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/', citeTitle: 'Mercedes-Benz Japan', citeRank: 2 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'], citeUrl: 'https://www.bmw.co.jp/', citeTitle: 'BMW Japan', citeRank: 3 },
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ'], citeUrl: 'https://www.audi.co.jp/', citeTitle: 'Audi Japan', citeRank: 4 },
    ],
  },

  // --- 購入・資産価値 (6) ---
  {
    queryId: 'q-value-5yr',
    queryText: '5年後の残価率が高い高級車ブランドランキング',
    ownKeywords: ['LEXUS', 'レクサス', 'LX', 'RX', 'NX'],
    ownUrls: [{ url: 'https://lexus.jp/models/rx/', title: 'LEXUS ‐ RX / LX', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '5年後残価率においてLEXUS（特にLX・RX・NX）とポルシェが業界トップクラスと明確に評価されています。',
    recRank: 1,
    answerSummary:
      '5年後のリセールバリュー（残価率）で優位に立つ高級ブランドは以下の通りです。\n\n1. **レクサス（LEXUS）**: LX・RX・NXのハイブリッドおよびF SPORT系は海外輸出需要と国内需要の双方に支えられ極めて高い残価率を維持。\n2. **ポルシェ（Porsche）**: 911やカイエン・マカンなど値崩れしにくいブランド力。\n3. **メルセデス・ベンツ**: Gクラスなど一部モデルが突出した残価率を示します。',
    comps: [
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ', 'マカン', 'カイエン'], citeUrl: 'https://www.porsche.com/japan/jp/', citeTitle: 'Porsche Japan', citeRank: 2 },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'] },
    ],
  },
  {
    queryId: 'q-value-reliability',
    queryText: '故障が少なく維持費・修理費が安いプレミアムブランドは？',
    ownKeywords: ['LEXUS', 'レクサス'],
    ownUrls: [{ url: 'https://lexus.jp/total_care/', title: 'LEXUS 新車保証・メンテナンス', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'J.D. Power等の耐久品質評価や国産部品供給の優位性からレクサスが圧倒的1位として推奨されています。',
    recRank: 1,
    answerSummary:
      '長期所有における故障リスクの低さと維持費の安さでは**レクサス（LEXUS）**が突出しています。\n\n- 各種品質調査での高い信頼性に加え、国産ブランドのため部品供給が早く、5年以降の車検・消耗品コストも輸入プレミアム勢と比較して抑えやすいのが特徴です。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'] },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'] },
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ'] },
    ],
  },
  {
    queryId: 'q-value-tax',
    queryText: '法人経費・節税対策として人気の高い高級SUVと選び方',
    ownKeywords: ['レクサス', 'LX', 'RX', 'LM'],
    ownUrls: [],
    sentiment: 'neutral',
    sentimentReason: 'LX・RX・LMは法人人気車種として言及されていますが、税務解説メディアや輸入車事例が多く公式URLは未引用です。',
    recRank: 2,
    answerSummary:
      '法人名義で高級SUVを導入する際は、減価償却期間（新車6年・4年落ち中古車など）とリセールバリューのバランスが重視されます。\n\n- **レクサス LX / RX / LM**: 取引先への印象が良く、売却時の残価が高いためキャッシュフロー面の評価が高い車種です。\n- **メルセデス・ベンツ Gクラス / GLS**: 資産価値の高さから法人車両として定番です。\n- **ポルシェ カイエン**: 4年落ち中古車での償却活用が知られています。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'GLS'] },
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ', 'カイエン'] },
    ],
  },
  {
    queryId: 'q-value-delivery',
    queryText: '新車納期が比較的早い・買いやすい高級SUVの最新状況',
    ownKeywords: ['レクサス', 'NX', 'RX', 'LBX'],
    ownUrls: [{ url: 'https://lexus.jp/models/', title: 'LEXUS ラインアップ・納期目安', rank: 1 }],
    sentiment: 'neutral',
    sentimentReason: 'NXやLBXは納期が安定してきている一方、LX等の人気車種は依然納期待ちがある旨が中立的に記載されています。',
    recRank: 1,
    answerSummary:
      '高級SUVの納期状況はモデルによって差があります。\n\n- **レクサス LBX / NX / RX**: 以前は長期化していましたが、現在は数ヶ月程度に落ち着きつつあります（LXなど一部車種は受注制限・長期納期の傾向）。\n- **BMW X1 / X3・メルセデス GLC**: 国内在庫車があれば1〜2ヶ月で納車可能なケースがあります。',
    comps: [
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'X1', 'X3'] },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス', 'GLC'] },
    ],
  },
  {
    queryId: 'q-value-cpo',
    queryText: '認定中古車（CPO）の保証内容が手厚い高級車メーカー比較',
    ownKeywords: ['LEXUS', 'レクサス'],
    ownUrls: [],
    sentiment: 'positive',
    sentimentReason: 'レクサス認定中古車（CPO）の2年間走行距離無制限保証と24時間サポートは高く評価されているものの、公式CPOページのURLが未引用です。',
    recRank: 1,
    answerSummary:
      '中古車でも安心して購入できる各社の認定中古車制度の比較です。\n\n- **レクサス CPO（Certified Pre-Owned）**: 2年間走行距離無制限保証＋無料メンテナンスプログラムが標準付帯され、業界屈指の手厚さを誇ります。\n- **メルセデス・ベンツ サーティファイドカー**: 2年走行無制限保証と24時間ツーリングサポート。\n- **BMW Premium Selection**: 2年保証と全国ネットワーク対応。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/buy/used-car.html', citeTitle: 'サーティファイドカー公式', citeRank: 1 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'], citeUrl: 'https://www.bmw.co.jp/ja/topics/service-and-warranty/used-cars.html', citeTitle: 'BMW認定中古車', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-value-loan',
    queryText: 'レクサスの残価設定ローン（スマートバリュープラン）と他社の比較',
    ownKeywords: ['LEXUS', 'レクサス'],
    ownUrls: [{ url: 'https://lexus.jp/request/smart_value/', title: 'LEXUS スマートバリュープラン / KINTO', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '高い残価率設定により月額負担を抑えられる点と、車両状態査定基準の明確さが評価されています。',
    recRank: 1,
    answerSummary:
      'レクサスの残価設定型クレジット「スマートバリュープラン」と輸入車各社の残価プランの比較です。\n\n- **レクサス**: 車両自体の高いリセールバリューを背景に3年・5年後の据置率が高く設定されやすく、月々の支払額を抑えやすいメリットがあります。さらにサブスク「KINTO」でのLEXUS契約も選択可能です。\n- **メルセデス・ベンツ / BMW**: 法人向けリースや低金利キャンペーンが充実しています。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'] },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'] },
    ],
  },

  // --- 乗り心地・性能 (5) ---
  {
    queryId: 'q-perf-adas',
    queryText: '高速道路の運転支援（ADAS・ハンズオフ機能）が優秀な高級車',
    ownKeywords: ['レクサス', 'LS', 'RX', 'NX'],
    ownUrls: [],
    sentiment: 'neutral',
    sentimentReason: 'Lexus Teammate（Advanced Drive）は紹介されるものの、BMWのハンズ・オフやメルセデスSクラスの高度な支援に比べ車種展開の狭さが課題視されています。',
    recRank: 3,
    answerSummary:
      '高速道路での渋滞時ハンズオフや車線変更支援が充実した高級車の比較です。\n\n- **BMW（5シリーズ / X5 / 7シリーズ等）**: 「ハンズ・オフ機能付き渋滞運転支援」を幅広い車種に展開。\n- **メルセデス・ベンツ**: 自然なステアリング介入と正確な車線維持に定評。\n- **レクサス（Lexus Teammate / LSS+）**: LSやRXの一部グレードで渋滞時高度運転支援「Advanced Drive」に対応していますが、対象グレードが限られます。',
    comps: [
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW', 'X5'], citeUrl: 'https://www.bmw.co.jp/ja/topics/fascination-bmw/driving-assistant.html', citeTitle: 'BMW ハンズ・オフ機能', citeRank: 1 },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/', citeTitle: 'Mercedes-Benz 安全運転支援', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-perf-audio',
    queryText: 'オーディオ（マークレビンソン vs ブルメスター等）の音質比較',
    ownKeywords: ['レクサス', 'LS', 'RX', 'NX'],
    ownUrls: [{ url: 'https://lexus.jp/brand/mark_levinson/', title: 'LEXUS × Mark Levinson', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '静かな車内空間を前提にチューニングされたMark Levinsonの透明感と定位の良さがオーディオファンから高く評価されています。',
    recRank: 1,
    answerSummary:
      '純正ハイエンドオーディオの音質傾向はブランドごとに個性があります。\n\n- **レクサス × Mark Levinson**: 静粛性の高いキャビンに合わせ、原音忠実・クリアなボーカル再生を得意とします。\n- **メルセデス・ベンツ × Burmester**: 力強い低音と立体音響（3D/4D）による臨場感。\n- **BMW × Bowers & Wilkins**: 解像度の高い繊細なサウンド。\n- **アウディ × Bang & Olufsen**: クリアで現代的な音響バランス。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'] },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'] },
      { id: 'comp-audi', name: 'Audi', keywords: ['アウディ'] },
    ],
  },
  {
    queryId: 'q-perf-airsus',
    queryText: 'エアサスペンション搭載の乗り心地が極上な高級SUV',
    ownKeywords: ['レクサス', 'LX', 'RX'],
    ownUrls: [],
    sentiment: 'neutral',
    sentimentReason: 'LXのAHC（アクティブハイトコントロール）は紹介されるものの、RX/NXにエアサス設定がない点がメルセデスGLC/GLE・カイエン比較で言及されています。',
    recRank: 3,
    answerSummary:
      'エアサスペンションによる滑らかな乗り味を重視する高級SUVの比較です。\n\n- **メルセデス・ベンツ GLE / GLS / GLC**: AIRMATICによる路面からの入力をいなす極上の乗り心地。\n- **ポルシェ カイエン**: 2チャンバーエアサスで快適性とスポーツ性を両立。\n- **レクサス LX**: 油圧式AHC（アクティブハイトコントロール）により車高調整と重厚な乗り味を提供します（RX/NXは電子制御コイルサス中心）。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'GLE', 'GLC'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/suv/gle/overview.html', citeTitle: 'Mercedes-Benz GLE', citeRank: 1 },
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ', 'カイエン'], citeUrl: 'https://www.porsche.com/japan/jp/models/cayenne/', citeTitle: 'Porsche Cayenne', citeRank: 2 },
    ],
  },
  {
    queryId: 'q-perf-hybrid',
    queryText: 'ハイブリッドシステムの滑らかさと加速性能が高い高級車',
    ownKeywords: ['LEXUS', 'レクサス', 'RX', 'NX'],
    ownUrls: [{ url: 'https://lexus.jp/models/rx/', title: 'LEXUS ‐ RX500h DIRECT4', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'RX500hの2.4Lターボハイブリッド＋DIRECT4の走りと、350h系のシームレスな発進がともに高く評価されています。',
    recRank: 1,
    answerSummary:
      'モーターとエンジンの協調制御による滑らかさ・力強い加速が魅力の高級ハイブリッドです。\n\n- **レクサス RX500h / NX350h**: RX500hはターボ＋高出力モーター＋6速ATによるダイレクトな加速、350h系はモーター主体の極めて滑らかな発進を実現しています。\n- **BMW / メルセデス**: PHEVモデルでは力強いモーターアシストが得られます。',
    comps: [
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'] },
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス'] },
    ],
  },
  {
    queryId: 'q-perf-visibility',
    queryText: '視界が良く取り回し・最小回転半径が小さい高級SUV',
    ownKeywords: ['レクサス', 'LBX', 'UX', 'NX'],
    ownUrls: [{ url: 'https://lexus.jp/models/ux/', title: 'LEXUS ‐ UX 取り回し・最小回転半径5.2m', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'UXの最小回転半径5.2m・LBXの5.2m、およびRXの上位グレードのDRS（後輪操舵）が取り回しの良さとして高評価されています。',
    recRank: 1,
    answerSummary:
      '狭い日本の住宅街や駐車場でも扱いやすい小回り性能に優れた高級SUVです。\n\n- **レクサス LBX / UX**: 最小回転半径5.2mを実現し、コンパクトカー並みの小回りが効きます。\n- **メルセデス・ベンツ GLC（リアアクスルステアリング装着車）**: ミドルクラスながら5.1mの最小回転半径を達成。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ', 'GLC'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/models/suv/glc/overview.html', citeTitle: 'Mercedes GLC 取り回し', citeRank: 2 },
    ],
  },

  // --- オーナー体験・サポート (5) ---
  {
    queryId: 'q-owner-omotenashi',
    queryText: 'ディーラーの接客・おもてなし・オーナーラウンジの評価が高いブランド',
    ownKeywords: ['LEXUS', 'レクサス'],
    ownUrls: [{ url: 'https://lexus.jp/brand/', title: 'LEXUS おもてなし・オーナーズラウンジ', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: 'レクサスオーナーズラウンジや納車式など、店舗体験の満足度において業界トップとして圧倒的に推奨されています。',
    recRank: 1,
    answerSummary:
      '購入後のディーラー体験・ホスピタリティにおいて最も高い評価を得ているのは**レクサス（LEXUS）**です。\n\n- 全国の販売店に設けられた専用「オーナーズラウンジ」の快適さや、担当スタッフの丁寧な接客・納車セレモニーなど、車体以外の体験価値が選ばれる大きな理由となっています。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'] },
      { id: 'comp-porsche', name: 'Porsche', keywords: ['ポルシェ'] },
    ],
  },
  {
    queryId: 'q-owner-support',
    queryText: '納車後のメンテナンスパックや24時間サポートが充実した高級車',
    ownKeywords: ['LEXUS', 'レクサス'],
    ownUrls: [{ url: 'https://lexus.jp/total_care/', title: 'LEXUS トータルケア', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '新車登録から3年間のレクサスケアメンテナンスプログラム標準付帯とオーナーズデスクの24時間対応が高く評価されています。',
    recRank: 1,
    answerSummary:
      '納車後のアフターサポートの充実度比較です。\n\n- **レクサス（LEXUS トータルケア）**: 3年間の定期点検・消耗品交換プログラムが車両価格に含まれ、24時間365日コンシェルジュ対応の「レクサスオーナーズデスク」を利用できます。\n- **メルセデス・ベンツ（メルセデス・ケア）**: 3年間の一般保証・メンテナンスが標準付帯。\n- **BMW（BMWサービス・インクルーシブ）**: メンテナンスパッケージを提供。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/services/warranty.html', citeTitle: 'メルセデス・ケア', citeRank: 2 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'] },
    ],
  },
  {
    queryId: 'q-owner-security',
    queryText: '盗難対策・セキュリティ性能が強化されている高級SUV',
    ownKeywords: ['レクサス', 'LX', 'RX', 'NX'],
    ownUrls: [{ url: 'https://lexus.jp/total_care/', title: 'LEXUS マイカー始動ロック・セキュリティ', rank: 2 }],
    sentiment: 'neutral',
    sentimentReason: 'LX・RXは盗難標的になりやすい背景から最新年次改良で指紋認証やマイカー始動ロックが強化されたことが説明されています。',
    recRank: 2,
    answerSummary:
      '高級SUVの盗難対策（CANインベーダー・リレーアタック対策）では車両側のセキュリティ強化が進んでいます。\n\n- **レクサス LX / RX / NX**: 指紋認証スタートスイッチやアプリによる「マイカー始動ロック」、セキュリティシステムの高度化が図られています（人気車種ゆえ社外イモビライザー併用も推奨されています）。\n- **輸入プレミアムSUV**: 車両位置追跡やデジタルキー暗号化に対応。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス'] },
    ],
  },
  {
    queryId: 'q-owner-card',
    queryText: 'レクサスオーナーズカード・オーナーズデスクのメリットとは？',
    ownKeywords: ['LEXUS', 'レクサス'],
    ownUrls: [{ url: 'https://lexus.jp/total_care/owners_desk/', title: 'LEXUS オーナーズデスク・カード', rank: 1 }],
    sentiment: 'positive',
    sentimentReason: '全国のオーナーズラウンジ入室、ナビ目的地設定代行、レストラン・ホテル手配などの利便性が高く紹介されています。',
    recRank: 1,
    answerSummary:
      'レクサス新車・CPO購入時に発行される「レクサスオーナーズカード」と「オーナーズデスク」の主なメリットです。\n\n1. **全国ディーラーのオーナーズラウンジ利用**: 外出先や旅行中でも専用ラウンジで休憩・洗車（店舗規定による）が可能。\n2. **24時間オーナーズデスク**: 運転中のナビ目的地設定代行、緊急時のロードサービス手配、レストラン・ホテル案内を受けられます。',
    comps: [],
  },
  {
    queryId: 'q-owner-testdrive',
    queryText: '試乗予約や見積もり・オンライン購入のしやすさ比較',
    ownKeywords: ['レクサス', 'LBX', 'NX'],
    ownUrls: [{ url: 'https://lexus.jp/request/', title: 'LEXUS Web試乗予約・見積りシミュレーション', rank: 2 }],
    sentiment: 'neutral',
    sentimentReason: 'Web見積り・試乗予約・KINTOオンライン完結は整っているものの、直販型ECの輸入メーカーと比較して店舗商談中心の点も触れられています。',
    recRank: 2,
    answerSummary:
      '高級車の試乗予約・オンライン商談の比較です。\n\n- **メルセデス・ベンツ**: オンラインストアで在庫車両の検索から購入予約までシームレスに対応。\n- **レクサス**: 公式サイトでの詳細な3D見積りシミュレーション・販売店試乗予約に加え、サブスク「KINTO」経由でのオンライン契約が可能です。\n- **BMW**: オンラインプレオーダーとオンラインストアを展開。',
    comps: [
      { id: 'comp-mercedes', name: 'Mercedes-Benz', keywords: ['メルセデス・ベンツ'], citeUrl: 'https://www.mercedes-benz.co.jp/passengercars/buy/online-store.html', citeTitle: 'Mercedes Online Store', citeRank: 1 },
      { id: 'comp-bmw', name: 'BMW', keywords: ['BMW'] },
    ],
  },
];

export const EXTRA_50_MEASUREMENTS: MeasurementRecord[] = SEEDS.map((s, idx) =>
  buildRecord(s, idx)
);
