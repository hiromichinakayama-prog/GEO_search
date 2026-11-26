import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import express from 'express';
import JSZip from 'jszip';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';
const GEMINI_LITE_MODEL = 'gemini-3.1-flash-lite';
const DASHBOARD_PASSWORD = process.env.DASHBOARD_PASSWORD || 'lexus';
const AUTH_SECRET = crypto
  .createHash('sha256')
  .update(`${DASHBOARD_PASSWORD}:lexus-geo-tracker-auth-v1`)
  .digest();

function safePasswordMatches(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function createAuthToken(): string {
  const nonce = crypto.randomBytes(16).toString('hex');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(nonce).digest('hex');
  return `${nonce}.${sig}`;
}

function verifyAuthToken(token: string | undefined | null): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(nonce)
    .digest('hex');
  if (sig.length !== expectedSig.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  const alt = req.headers['x-dashboard-token'];
  if (typeof alt === 'string' && alt.trim()) {
    return alt.trim();
  }
  return null;
}

function requireDashboardAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const token = extractBearerToken(req);
  if (!verifyAuthToken(token)) {
    return res.status(401).json({
      code: 'AUTH_REQUIRED',
      error: 'セッションが無効です。パスワードを入力して再度ログインしてください。',
    });
  }
  next();
}

interface CompetitorInput {
  id: string;
  name: string;
  keywords: string[];
  domain: string;
}

interface BrandConfigInput {
  brandName: string;
  keywords: string[];
  domain: string;
  competitors: CompetitorInput[];
  engineMode?: string;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY が設定されていません。Settings > Secrets パネルで API キーを確認してください。'
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 400;
    err.code = 'API_KEY_MISSING';
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];
}

function extractDomainFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return normalizeDomain(url);
  }
}

function matchesDomain(url: string, title: string, targetDomain: string): boolean {
  if (!targetDomain) return false;
  const cleanTarget = normalizeDomain(targetDomain);
  if (!cleanTarget) return false;
  const urlDomain = extractDomainFromUrl(url);
  const titleLower = (title || '').toLowerCase();
  const urlLower = (url || '').toLowerCase();
  return (
    urlDomain === cleanTarget ||
    urlDomain.endsWith(`.${cleanTarget}`) ||
    urlLower.includes(cleanTarget) ||
    titleLower.includes(cleanTarget)
  );
}

function findMatchedKeywords(text: string, keywords: string[]): string[] {
  const lower = text.toLowerCase();
  const matched: string[] = [];
  for (const kw of keywords) {
    const clean = kw.trim();
    if (!clean) continue;
    // Use boundary-aware matching for short ASCII model codes like NX, RX, LX, X3, iX
    if (/^[a-zA-Z0-9]{1,4}$/.test(clean)) {
      const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i');
      if (regex.test(text)) {
        matched.push(clean);
      }
    } else if (lower.includes(clean.toLowerCase())) {
      matched.push(clean);
    }
  }
  return Array.from(new Set(matched));
}

function extractUrlsFromText(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s)\]>」』"']+/g);
  return matches ? Array.from(new Set(matches)) : [];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: GEMINI_MODEL });
  });

  app.get('/api/auth/status', (req, res) => {
    const token = extractBearerToken(req);
    res.json({ authenticated: verifyAuthToken(token) });
  });

  app.post('/api/auth/verify', (req, res) => {
    const { password } = req.body as { password?: string };
    if (typeof password !== 'string' || !safePasswordMatches(password, DASHBOARD_PASSWORD)) {
      return res.status(401).json({ error: 'パスワードが正しくありません。' });
    }
    return res.json({ ok: true, token: createAuthToken() });
  });

  app.use('/api/geo', requireDashboardAuth);

  app.get('/api/geo/export-source', async (_req, res) => {
    try {
      const zip = new JSZip();
      const baseDir = path.resolve(__dirname);

      const allowedRootFiles = [
        'package.json',
        'bun.lock',
        'tsconfig.json',
        'vite.config.ts',
        'server.ts',
        'index.html',
        'metadata.json',
        '.env.example',
        '.gitignore',
      ];

      for (const relFile of allowedRootFiles) {
        const absPath = path.resolve(baseDir, relFile);
        if (!absPath.startsWith(baseDir + path.sep)) continue;
        if (!fs.existsSync(absPath)) continue;
        const stat = fs.lstatSync(absPath);
        if (stat.isSymbolicLink() || !stat.isFile()) continue;
        zip.file(relFile, fs.readFileSync(absPath));
      }

      const excludedRelPrefixes = [
        'public/assets/aistudio',
        'node_modules',
        'dist',
        '.git',
        '.aistudio',
      ];

      const addDirRecursively = (relDir: string) => {
        const absDir = path.resolve(baseDir, relDir);
        if (!absDir.startsWith(baseDir + path.sep) || !fs.existsSync(absDir)) {
          return;
        }
        const entries = fs.readdirSync(absDir, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isSymbolicLink()) continue;
          const relPath = path.posix.join(relDir, entry.name);
          if (
            excludedRelPrefixes.some(
              (prefix) => relPath === prefix || relPath.startsWith(`${prefix}/`)
            )
          ) {
            continue;
          }
          if (entry.name.startsWith('.env') && entry.name !== '.env.example') {
            continue;
          }
          const absEntry = path.resolve(baseDir, relPath);
          if (!absEntry.startsWith(baseDir + path.sep)) continue;

          if (entry.isDirectory()) {
            addDirRecursively(relPath);
          } else if (entry.isFile()) {
            zip.file(relPath, fs.readFileSync(absEntry));
          }
        }
      };

      addDirRecursively('src');
      addDirRecursively('public');

      const readmeContent = `# LEXUS GEO Tracker - Source Export

このZIPには、別アカウントの Google AI Studio（GitHub連携経由）やローカル環境へ開発を引き継ぐためのソースコード一式が含まれています（APIキー・シークレット類・チャット添付画像は除外されています）。

## 引き継ぎ手順（別アカウントの AI Studio）
1. ZIPファイルを解凍し、GitHub の Private リポジトリにアップロード（Push）します。
2. 引き継ぎ先アカウントの Google AI Studio で **Import from GitHub** から対象リポジトリを読み込みます。
3. AI Studio の Secrets 設定で \`GEMINI_API_KEY\`（および必要に応じて \`DASHBOARD_PASSWORD\`）を設定します。

## ローカル環境での起動手順
\`\`\`bash
npm install
cp .env.example .env
# .env 内の GEMINI_API_KEY を設定（必要に応じて DASHBOARD_PASSWORD も設定）
npm run dev
\`\`\`
`;
      zip.file('README.md', readmeContent);

      const archiveBuffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="lexus-geo-tracker-source.zip"'
      );
      res.setHeader('Cache-Control', 'no-store');
      return res.send(archiveBuffer);
    } catch (error) {
      console.error('Source export error:', error);
      return res.status(500).json({
        error: 'ソースコードZIPの作成中にエラーが発生しました。',
      });
    }
  });

  app.post('/api/geo/measure', async (req, res) => {
    try {
      const { query, queryId, brandConfig } = req.body as {
        query?: string;
        queryId?: string;
        brandConfig?: BrandConfigInput;
      };

      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: '計測対象のクエリが指定されていません。' });
      }
      if (!brandConfig || !brandConfig.brandName) {
        return res.status(400).json({ error: 'ブランド設定が不正です。' });
      }

      const ai = getAiClient();
      const useSearchGrounding = brandConfig.engineMode !== 'gemini_standard';
      const targetModel =
        brandConfig.engineMode === 'gemini_standard'
          ? GEMINI_LITE_MODEL
          : GEMINI_MODEL;

      // Single-call AI Overview response (with optional Google Search Grounding) + inline sentiment tag
      const searchResponse = await ai.models.generateContent({
        model: targetModel,
        contents: query.trim(),
        config: {
          ...(useSearchGrounding ? { tools: [{ googleSearch: {} }] } : {}),
          systemInstruction: `あなたは日本の自動車・モビリティ市場に精通したAI検索アシスタントです。ユーザーの質問に対して、最新の公式情報や市場評価を踏まえ、具体的で客観的かつ分かりやすい日本語の回答を作成してください。比較質問では主要ブランドや車種名、特徴、選び方を整理し、見出しや箇条書きを活用して読みやすく回答してください。

回答の最後に、必ず次の形式で対象ブランド「${brandConfig.brandName}（関連キーワード: ${(brandConfig.keywords || []).join(', ')}）」への評価メタデータを1行だけ追記してください:
[GEO_META]{"sentiment":"positive|neutral|negative|none","sentimentReason":"日本語1〜2文の簡潔な判定理由","recommendationRank":0}[/GEO_META]
※recommendationRankは回答内で対象ブランドが何番目に紹介/推奨されたか（1以上の整数、未登場・順位付け不能な場合は0）。`,
        },
      });

      const rawAnswerText = (searchResponse.text ?? '').trim();
      let parsedMeta: {
        sentiment?: string;
        sentimentReason?: string;
        recommendationRank?: number;
      } | null = null;

      const metaMatch = rawAnswerText.match(/\[GEO_META\]([\s\S]*?)\[\/GEO_META\]/);
      if (metaMatch?.[1]) {
        try {
          parsedMeta = JSON.parse(metaMatch[1].trim()) as {
            sentiment?: string;
            sentimentReason?: string;
            recommendationRank?: number;
          };
        } catch {
          parsedMeta = null;
        }
      }

      const answerText = rawAnswerText
        .replace(/\[GEO_META\][\s\S]*?\[\/GEO_META\]/g, '')
        .trim();
      const groundingMetadata = searchResponse.candidates?.[0]?.groundingMetadata;
      const groundingChunks = groundingMetadata?.groundingChunks ?? [];
      const searchQueries = groundingMetadata?.webSearchQueries ?? [];

      const ownDomain = normalizeDomain(brandConfig.domain);
      const competitors = Array.isArray(brandConfig.competitors)
        ? brandConfig.competitors
        : [];

      // Build citation list from grounding chunks + explicit URLs in answer
      const seenUrls = new Set<string>();
      const rawSources: Array<{ url: string; title: string }> = [];

      for (const chunk of groundingChunks) {
        const uri = chunk.web?.uri;
        const title = chunk.web?.title || uri || '';
        if (uri && !seenUrls.has(uri)) {
          seenUrls.add(uri);
          rawSources.push({ url: uri, title });
        }
      }

      for (const inlineUrl of extractUrlsFromText(answerText)) {
        if (!seenUrls.has(inlineUrl)) {
          seenUrls.add(inlineUrl);
          rawSources.push({ url: inlineUrl, title: extractDomainFromUrl(inlineUrl) });
        }
      }

      const citations = rawSources.map((src, idx) => {
        const isOwn = matchesDomain(src.url, src.title, ownDomain);
        let matchedCompetitorId: string | null = null;
        if (!isOwn) {
          for (const comp of competitors) {
            if (matchesDomain(src.url, src.title, comp.domain)) {
              matchedCompetitorId = comp.id;
              break;
            }
          }
        }
        const extractedDomain = extractDomainFromUrl(src.url);
        const displayDomain =
          extractedDomain.includes('vertexaisearch.cloud.google.com') && src.title
            ? src.title
            : extractedDomain;

        return {
          rank: idx + 1,
          url: src.url,
          title: src.title || displayDomain,
          domain: displayDomain,
          isOwnDomain: isOwn,
          matchedCompetitorId,
        };
      });

      const ownMatchedKeywords = findMatchedKeywords(answerText, [
        brandConfig.brandName,
        ...(brandConfig.keywords || []),
      ]);
      const ownMentioned = ownMatchedKeywords.length > 0;

      const ownCitations = citations.filter((c) => c.isOwnDomain);
      const ownCited = ownCitations.length > 0;
      const ownCitationRank = ownCited ? ownCitations[0].rank : null;
      const ownCitedUrls = ownCitations.map((c) =>
        c.url.includes('vertexaisearch.cloud.google.com') && c.title
          ? `${c.title} (${c.url})`
          : c.url
      );

      const competitorPresences = competitors.map((comp) => {
        const matchedKeywords = findMatchedKeywords(answerText, [
          comp.name,
          ...(comp.keywords || []),
        ]);
        const compCitations = citations.filter((c) => c.matchedCompetitorId === comp.id);
        return {
          competitorId: comp.id,
          competitorName: comp.name,
          mentioned: matchedKeywords.length > 0,
          cited: compCitations.length > 0,
          citationRank: compCitations.length > 0 ? compCitations[0].rank : null,
          matchedKeywords,
        };
      });

      // Derive sentiment & recommendation rank from single-call metadata (with deterministic fallback)
      let sentiment: 'positive' | 'neutral' | 'negative' | 'none' = ownMentioned
        ? 'neutral'
        : 'none';
      let sentimentReason = ownMentioned
        ? `${brandConfig.brandName}への言及が確認されました。`
        : `今回の回答では${brandConfig.brandName}への直接的な言及は検出されませんでした。`;
      let recommendationRank: number | null = null;

      if (ownMentioned && parsedMeta) {
        if (
          parsedMeta.sentiment === 'positive' ||
          parsedMeta.sentiment === 'neutral' ||
          parsedMeta.sentiment === 'negative'
        ) {
          sentiment = parsedMeta.sentiment;
        }
        if (parsedMeta.sentimentReason) {
          sentimentReason = parsedMeta.sentimentReason;
        }
        if (
          typeof parsedMeta.recommendationRank === 'number' &&
          parsedMeta.recommendationRank > 0
        ) {
          recommendationRank = parsedMeta.recommendationRank;
        }
      } else if (ownMentioned && answerText) {
        const positiveCues = ['おすすめ', '優れ', '高い', '静粛性', '強み', '人気', 'トップ', '魅力', '評価'];
        const negativeCues = ['課題', '弱点', '劣る', 'デメリット', '不満', '懸念'];
        const posHits = positiveCues.filter((w) => answerText.includes(w)).length;
        const negHits = negativeCues.filter((w) => answerText.includes(w)).length;
        if (negHits > posHits) {
          sentiment = 'negative';
          sentimentReason = `${brandConfig.brandName}に関する懸念点や課題への言及が含まれています。`;
        } else if (posHits >= 2) {
          sentiment = 'positive';
          sentimentReason = `${brandConfig.brandName}の静粛性・評価・強みに触れた推奨的な紹介が確認されました。`;
        } else {
          sentiment = 'neutral';
          sentimentReason = `${brandConfig.brandName}が比較対象・選択肢の一つとして客観的に紹介されています。`;
        }
      }

      const measurement = {
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        queryId: queryId || `q-${Date.now()}`,
        queryText: query.trim(),
        measuredAt: new Date().toISOString(),
        engineLabel: useSearchGrounding
          ? 'Gemini 4 Hydrogen + Google 検索グラウンディング'
          : 'Gemini 3.1 Flash Lite（無料枠対応・検索なし）',
        isSample: false,
        searchGroundingUsed: useSearchGrounding,
        searchQueries,
        answerText,
        ownMentioned,
        ownMatchedKeywords,
        ownCited,
        ownCitationRank,
        ownCitedUrls,
        sentiment,
        sentimentReason,
        recommendationRank,
        citations,
        competitors: competitorPresences,
      };

      return res.json({ measurement });
    } catch (error: unknown) {
      console.error('GEO measurement error:', error);
      const errObj = error as { status?: number; statusCode?: number; message?: string; code?: string };
      const status = errObj?.status || errObj?.statusCode || 500;
      const message = errObj?.message || 'AI計測の実行中にエラーが発生しました。';

      if (status === 403 || status === 400 || errObj?.code === 'API_KEY_MISSING') {
        return res.status(status).json({
          error:
            'Gemini API キーが無効または未設定です。Settings > Secrets パネルで GEMINI_API_KEY を確認してください。',
          details: message,
        });
      }
      if (status === 429) {
        const usedSearch = req.body?.brandConfig?.engineMode !== 'gemini_standard';
        return res.status(429).json({
          code: usedSearch ? 'GROUNDING_QUOTA_EXCEEDED' : 'RATE_LIMIT_EXCEEDED',
          error: usedSearch
            ? '「検索によるグラウンディング」は無料枠の上限が 0 に制限されています。無料枠で実測する場合は「無料枠モード（検索なし）」へ切り替えるか、Settings > Secrets で課金有効なキーを設定してください。'
            : '無料枠の連続実行上限（1分15回）に達しました。30秒ほど待ってから再試行してください。',
          details: message,
        });
      }
      return res.status(500).json({
        error: `計測リクエストに失敗しました: ${message}`,
      });
    }
  });

  app.post('/api/geo/analyze-issues', async (req, res) => {
    try {
      const { brandConfig, summaryRows } = req.body as {
        brandConfig?: BrandConfigInput;
        summaryRows?: Array<{
          queryId: string;
          queryText: string;
          ownMentioned: boolean;
          ownCited: boolean;
          ownCitationRank: number | null;
          sentiment: string;
          sentimentReason: string;
          competitorsCited: string[];
        }>;
      };

      if (!brandConfig || !Array.isArray(summaryRows) || summaryRows.length === 0) {
        return res.status(400).json({ error: '課題分析に必要な計測データが不足しています。' });
      }

      const ai = getAiClient();

      const prompt = `あなたはラグジュアリー自動車ブランド「${brandConfig.brandName}（公式ドメイン: ${brandConfig.domain}）」のAIO/GEO（生成AI検索最適化）シニアコンサルタントです。
以下の最新計測サマリーを分析し、現在のGEO上の優先課題を3〜4件抽出し、具体的かつ実務的な日本語コメント（改善アクション含む）を生成してください。

【計測データサマリー】
${JSON.stringify(summaryRows, null, 2)}
`;

      const requestConfig = {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              severity: {
                type: Type.STRING,
                description: '課題の重要度: high, medium, low のいずれか',
              },
              category: {
                type: Type.STRING,
                description: '課題カテゴリ（例: 公式URL未引用, EV領域強化, 引用順位改善, コンテンツ構造化）',
              },
              title: {
                type: Type.STRING,
                description: '課題の簡潔な見出し（35文字以内）',
              },
              comment: {
                type: Type.STRING,
                description: '具体的なデータ根拠と取るべき改善アクションを含むコメント（100〜180文字程度）',
              },
              relatedQueryId: {
                type: Type.STRING,
                description: '最も関連するクエリID（該当がない場合は空文字）',
              },
            },
            required: ['severity', 'category', 'title', 'comment', 'relatedQueryId'],
          },
        },
      };

      let response;
      try {
        response = await ai.models.generateContent({
          model: GEMINI_LITE_MODEL,
          contents: prompt,
          config: requestConfig,
        });
      } catch {
        response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: requestConfig,
        });
      }

      const parsed = JSON.parse((response.text ?? '[]').trim()) as Array<{
        severity?: string;
        category?: string;
        title?: string;
        comment?: string;
        relatedQueryId?: string;
      }>;

      const issues = parsed.slice(0, 5).map((item, idx) => {
        const matchedRow = summaryRows.find((r) => r.queryId === item.relatedQueryId);
        const severity =
          item.severity === 'high' || item.severity === 'medium' || item.severity === 'low'
            ? item.severity
            : 'medium';
        return {
          id: `ai-issue-${Date.now()}-${idx}`,
          severity,
          category: item.category || 'GEO改善課題',
          title: item.title || 'AI検索露出の改善ポイント',
          comment: item.comment || '',
          relatedQueryId: matchedRow ? matchedRow.queryId : undefined,
          relatedQueryText: matchedRow ? matchedRow.queryText : undefined,
          source: 'ai' as const,
        };
      });

      return res.json({ issues });
    } catch (error: unknown) {
      console.error('GEO issue analysis error:', error);
      const errObj = error as { status?: number; statusCode?: number; message?: string; code?: string };
      const status = errObj?.status || errObj?.statusCode || 500;
      const message = errObj?.message || '課題抽出分析中にエラーが発生しました。';
      if (status === 403 || status === 400 || errObj?.code === 'API_KEY_MISSING') {
        return res.status(status).json({
          error:
            'Gemini API キーが無効または未設定です。Settings > Secrets パネルで GEMINI_API_KEY を確認してください。',
        });
      }
      if (status === 429) {
        return res.status(429).json({
          error:
            'API レート制限（1分15回 / 1日500回）に達しました。30秒ほど待ってから再試行してください。',
        });
      }
      return res.status(status).json({ error: `課題分析に失敗しました: ${message}` });
    }
  });

  app.post('/api/geo/propose-actions', async (req, res) => {
    try {
      const { query, category, brandConfig, record } = req.body as {
        query?: string;
        category?: string;
        brandConfig?: BrandConfigInput;
        record?: {
          id?: string;
          ownMentioned?: boolean;
          ownMatchedKeywords?: string[];
          ownCited?: boolean;
          ownCitationRank?: number | null;
          searchGroundingUsed?: boolean;
          sentiment?: string;
          sentimentReason?: string;
          recommendationRank?: number | null;
          answerText?: string;
          citations?: Array<{ rank: number; domain: string; title: string; url: string; isOwnDomain: boolean }>;
          competitors?: Array<{ competitorName: string; mentioned: boolean; cited: boolean; citationRank: number | null }>;
        };
      };

      if (!query || !brandConfig || !record) {
        return res.status(400).json({ error: '対策案の生成に必要なデータが不足しています。' });
      }

      const ai = getAiClient();
      const citedDomains = (record.citations || [])
        .map((c) => `#${c.rank} ${c.domain} (${c.title})`)
        .join('\n  ');
      const compStatus = (record.competitors || [])
        .filter((c) => c.mentioned || c.cited)
        .map(
          (c) =>
            `${c.competitorName}: 言及=${c.mentioned ? 'あり' : 'なし'}, 引用=${c.cited ? `#${c.citationRank ?? '-'}` : 'なし'}`
        )
        .join(' / ');

      const prompt = `あなたはラグジュアリー自動車ブランド「${brandConfig.brandName}（公式サイト: ${brandConfig.domain}）」のAIO/GEO（生成AI検索最適化）シニアコンサルタントです。
以下の対象クエリと現在のAI計測結果を踏まえ、${brandConfig.brandName}がAI回答内の推奨順位・公式URL引用（${brandConfig.domain}）・ポジティブ評価を高めるための「具体的で実行可能な対策案」を3つ提案してください。

【対象クエリ】
カテゴリ: ${category || '一般比較'}
質問文: ${query}

【現在の計測結果】
- ブランド言及: ${record.ownMentioned ? `あり (${(record.ownMatchedKeywords || []).join(', ')})` : 'なし'}
- 公式URL引用 (${brandConfig.domain}): ${record.searchGroundingUsed === false ? '検索グラウンディングなしモードのため対象外' : record.ownCited ? `あり (#${record.ownCitationRank ?? '-'})` : '未獲得'}
- 評価センチメント: ${record.sentiment || 'unknown'}（理由: ${record.sentimentReason || '-'}）
- 推奨登場順: ${record.recommendationRank ? `#${record.recommendationRank}` : '順位なし'}
- 競合の露出状況: ${compStatus || '特記なし'}
- 現在引用されているURL一覧:
  ${citedDomains || '（なし）'}

【AI回答の抜粋】
${(record.answerText || '').slice(0, 700)}

※一般論ではなく、上記クエリで問われている車種・価格帯・比較軸と、実際に先行している競合・URLを踏まえた具体的なWebコンテンツ改善案（対象ページ、見出し/比較表/FAQ/Schema.org構造化データ、一次データ追記など）を日本語で提案してください。`;

      const requestConfig = {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'このクエリでGEO評価・引用を改善するための全体方針サマリー（1〜2文、90文字前後）',
            },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  priority: {
                    type: Type.STRING,
                    description: '優先度: 高, 中, 低 のいずれか1文字',
                  },
                  targetArea: {
                    type: Type.STRING,
                    description: '対策領域（例: 公式車種LP・比較表, FAQ・構造化データ, 試乗・費用一次情報）',
                  },
                  title: {
                    type: Type.STRING,
                    description: '対策案の簡潔なタイトル（28文字以内）',
                  },
                  detail: {
                    type: Type.STRING,
                    description: 'どのページにどのような情報・見出し・構造化データを追加すべきかの具体策（90〜150文字）',
                  },
                  expectedEffect: {
                    type: Type.STRING,
                    description: '期待されるGEO効果（例: 価格比較クエリでの公式URL引用獲得・推奨順位#1化）',
                  },
                },
                required: ['priority', 'targetArea', 'title', 'detail', 'expectedEffect'],
              },
            },
          },
          required: ['summary', 'steps'],
        },
      };

      let response;
      let usedModelLabel = 'Gemini 3.1 Flash Lite';
      try {
        response = await ai.models.generateContent({
          model: GEMINI_LITE_MODEL,
          contents: prompt,
          config: requestConfig,
        });
      } catch {
        usedModelLabel = 'Gemini 4 Hydrogen';
        response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: requestConfig,
        });
      }

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        summary?: string;
        steps?: Array<{
          priority?: string;
          targetArea?: string;
          title?: string;
          detail?: string;
          expectedEffect?: string;
        }>;
      };

      const steps = (Array.isArray(parsed.steps) ? parsed.steps : [])
        .slice(0, 3)
        .map((s) => ({
          priority: (s.priority === '高' || s.priority === '中' || s.priority === '低'
            ? s.priority
            : '中') as '高' | '中' | '低',
          targetArea: s.targetArea || '公式コンテンツ最適化',
          title: s.title || '一次情報の構造化と補強',
          detail: s.detail || '',
          expectedEffect: s.expectedEffect || 'AI引用・推奨評価の向上',
        }));

      return res.json({
        proposal: {
          queryId: req.body.queryId || '',
          recordId: record.id || '',
          generatedAt: new Date().toISOString(),
          modelLabel: usedModelLabel,
          summary:
            parsed.summary ||
            `${brandConfig.domain}の該当ページに一次比較データとFAQ構造化データを整備し、AI回答の引用・推奨順位を高めます。`,
          steps,
        },
      });
    } catch (error: unknown) {
      console.error('GEO action proposal error:', error);
      const errObj = error as { status?: number; statusCode?: number; message?: string; code?: string };
      const status = errObj?.status || errObj?.statusCode || 500;
      const message = errObj?.message || '対策案の生成中にエラーが発生しました。';
      if (status === 403 || status === 400 || errObj?.code === 'API_KEY_MISSING') {
        return res.status(status).json({
          error:
            'Gemini API キーが無効または未設定です。Settings > Secrets パネルで GEMINI_API_KEY を確認してください。',
        });
      }
      if (status === 429) {
        return res.status(429).json({
          error: 'API レート制限に達しました。少し待ってから「再生成」をお試しください。',
        });
      }
      return res.status(status).json({ error: `対策案の生成に失敗しました: ${message}` });
    }
  });

  app.post('/api/geo/propose-overall-actions', async (req, res) => {
    try {
      const { brandConfig, kpis, issues, categoryBreakdown } = req.body as {
        brandConfig?: BrandConfigInput;
        kpis?: {
          measuredCount: number;
          totalQueries: number;
          ownMentionRate: number;
          ownCitationRate: number;
          ownPositiveRate: number;
          ownSovRank: number;
          ownSovShare: number;
        };
        issues?: Array<{
          severity: string;
          category: string;
          title: string;
          comment: string;
        }>;
        categoryBreakdown?: Array<{
          category: string;
          total: number;
          mentioned: number;
          cited: number;
          positive: number;
        }>;
      };

      if (!brandConfig || !kpis) {
        return res.status(400).json({ error: '全体対策案の生成に必要なデータが不足しています。' });
      }

      const ai = getAiClient();

      const prompt = `あなたはラグジュアリー自動車ブランド「${brandConfig.brandName}（公式サイト: ${brandConfig.domain}）」のAIO/GEO（生成AI検索最適化）リードコンサルタントです。
以下の全クエリ計測KPI・カテゴリ別傾向・抽出済み課題をもとに、サイト全体として優先して取り組むべき「GEO改善ロードマップ（対策案3件）」を日本語で提案してください。

【全体KPIサマリー】
- 計測クエリ数: ${kpis.measuredCount} / ${kpis.totalQueries}件
- ブランド言及率: ${kpis.ownMentionRate.toFixed(1)}%
- 公式URL引用率 (${brandConfig.domain}): ${kpis.ownCitationRate.toFixed(1)}%
- ポジティブ推奨率: ${kpis.ownPositiveRate.toFixed(1)}%
- Share of Voice 順位: #${kpis.ownSovRank} (シェア ${kpis.ownSovShare.toFixed(1)}%)

【カテゴリ別傾向】
${JSON.stringify(categoryBreakdown || [], null, 2)}

【抽出されている主要課題】
${JSON.stringify((issues || []).slice(0, 6), null, 2)}

※抽象論ではなく、${brandConfig.domain} のどの領域（EV比較ページ、エントリー車種LP、CPO保証・費用解説、FAQ構造化データ等）をどう改善し、どのKPIを何%引き上げるかまで踏み込んだ実務的な対策案を作成してください。`;

      const requestConfig = {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strategySummary: {
              type: Type.STRING,
              description: '現在の全体傾向を踏まえた最優先のGEO改善方針サマリー（2文以内、110文字前後）',
            },
            actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  priority: {
                    type: Type.STRING,
                    description: '優先度: 高, 中, 低 のいずれか1文字',
                  },
                  targetArea: {
                    type: Type.STRING,
                    description: '対象領域（例: EV・BEV比較LP, コンパクト価格帯FAQ, CPO保証・法人試算）',
                  },
                  title: {
                    type: Type.STRING,
                    description: '施策タイトル（26文字以内）',
                  },
                  detail: {
                    type: Type.STRING,
                    description: '具体的な改修・コンテンツ実装手順（90〜140文字）',
                  },
                  expectedEffect: {
                    type: Type.STRING,
                    description: '狙うKPI改善効果（例: EV領域の公式URL引用獲得・ポジティブ推奨率+10%向上）',
                  },
                },
                required: ['priority', 'targetArea', 'title', 'detail', 'expectedEffect'],
              },
            },
          },
          required: ['strategySummary', 'actions'],
        },
      };

      let response;
      let usedModelLabel = 'Gemini 3.1 Flash Lite';
      try {
        response = await ai.models.generateContent({
          model: GEMINI_LITE_MODEL,
          contents: prompt,
          config: requestConfig,
        });
      } catch {
        usedModelLabel = 'Gemini 4 Hydrogen';
        response = await ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: requestConfig,
        });
      }

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        strategySummary?: string;
        actions?: Array<{
          priority?: string;
          targetArea?: string;
          title?: string;
          detail?: string;
          expectedEffect?: string;
        }>;
      };

      const actions = (Array.isArray(parsed.actions) ? parsed.actions : [])
        .slice(0, 3)
        .map((a) => ({
          priority: (a.priority === '高' || a.priority === '中' || a.priority === '低'
            ? a.priority
            : '中') as '高' | '中' | '低',
          targetArea: a.targetArea || '公式コンテンツ最適化',
          title: a.title || '一次情報・比較表の拡充',
          detail: a.detail || '',
          expectedEffect: a.expectedEffect || 'AI引用率および推奨度の改善',
        }));

      return res.json({
        plan: {
          generatedAt: new Date().toISOString(),
          modelLabel: usedModelLabel,
          isSample: false,
          strategySummary:
            parsed.strategySummary ||
            `${brandConfig.domain}のEV比較・コンパクト価格帯・保証ページの構造化データと一次比較表を補強し、競合に対する引用シェアを拡大します。`,
          actions,
        },
      });
    } catch (error: unknown) {
      console.error('Overall action plan error:', error);
      const errObj = error as { status?: number; statusCode?: number; message?: string; code?: string };
      const status = errObj?.status || errObj?.statusCode || 500;
      const message = errObj?.message || '全体対策案の生成中にエラーが発生しました。';
      if (status === 403 || status === 400 || errObj?.code === 'API_KEY_MISSING') {
        return res.status(status).json({
          error:
            'Gemini API キーが無効または未設定です。Settings > Secrets パネルで GEMINI_API_KEY を確認してください。',
        });
      }
      if (status === 429) {
        return res.status(429).json({
          error: 'API レート制限に達しました。少し待ってから「対策案を更新」をお試しください。',
        });
      }
      return res.status(status).json({ error: `全体対策案の生成に失敗しました: ${message}` });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LEXUS GEO Tracker server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
