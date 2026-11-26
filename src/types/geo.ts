export type SentimentType = 'positive' | 'neutral' | 'negative' | 'none';

export type EngineMode = 'gemini_standard' | 'gemini_grounding' | 'external_serp';

export type AppView = 'dashboard' | 'queries' | 'competitors' | 'settings';

export interface CompetitorConfig {
  id: string;
  name: string;
  keywords: string[];
  domain: string;
  color: string;
}

export interface BrandConfig {
  brandName: string;
  keywords: string[];
  domain: string;
  competitors: CompetitorConfig[];
  engineMode: EngineMode;
  externalSerpProvider: string;
  externalSerpEndpoint: string;
}

export interface TargetQuery {
  id: string;
  query: string;
  category: string;
  createdAt: string;
}

export interface CitationSource {
  rank: number;
  url: string;
  title: string;
  domain: string;
  isOwnDomain: boolean;
  matchedCompetitorId: string | null;
}

export interface CompetitorPresence {
  competitorId: string;
  competitorName: string;
  mentioned: boolean;
  cited: boolean;
  citationRank: number | null;
  matchedKeywords: string[];
}

export interface MeasurementRecord {
  id: string;
  queryId: string;
  queryText: string;
  measuredAt: string;
  engineLabel: string;
  isSample?: boolean;
  searchGroundingUsed?: boolean;
  searchQueries: string[];
  answerText: string;
  ownMentioned: boolean;
  ownMatchedKeywords: string[];
  ownCited: boolean;
  ownCitationRank: number | null;
  ownCitedUrls: string[];
  sentiment: SentimentType;
  sentimentReason: string;
  recommendationRank: number | null;
  citations: CitationSource[];
  competitors: CompetitorPresence[];
}

export interface BrandMetricPoint {
  brandId: string;
  brandName: string;
  mentionRate: number;
  citationRate: number;
  shareOfVoice: number;
}

export interface HistoricalSnapshot {
  date: string; // YYYY-MM-DD
  label: string; // MM/DD
  totalQueries: number;
  ownMentionRate: number;
  ownCitationRate: number;
  ownPositiveRate: number;
  ownSovRank: number;
  brands: BrandMetricPoint[];
}

export type IssueSeverity = 'high' | 'medium' | 'low';

export interface GeoIssue {
  id: string;
  severity: IssueSeverity;
  category: string;
  title: string;
  comment: string;
  relatedQueryId?: string;
  relatedQueryText?: string;
  source: 'auto' | 'ai';
}

export interface GeoActionStep {
  priority: '高' | '中' | '低';
  targetArea: string;
  title: string;
  detail: string;
  expectedEffect: string;
}

export interface QueryActionProposal {
  queryId: string;
  recordId: string;
  generatedAt: string;
  modelLabel: string;
  summary: string;
  steps: GeoActionStep[];
}

export interface OverallActionPlan {
  generatedAt: string;
  modelLabel: string;
  isSample?: boolean;
  strategySummary: string;
  actions: GeoActionStep[];
}

