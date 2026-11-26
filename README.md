# LEXUS GEO Tracker - Source Export

このZIPには、別アカウントの Google AI Studio（GitHub連携経由）やローカル環境へ開発を引き継ぐためのソースコード一式が含まれています（APIキー・シークレット類・チャット添付画像は除外されています）。

## 引き継ぎ手順（別アカウントの AI Studio）
1. ZIPファイルを解凍し、GitHub の Private リポジトリにアップロード（Push）します。
2. 引き継ぎ先アカウントの Google AI Studio で **Import from GitHub** から対象リポジトリを読み込みます。
3. AI Studio の Secrets 設定で `GEMINI_API_KEY`（および必要に応じて `DASHBOARD_PASSWORD`）を設定します。

## ローカル環境での起動手順
```bash
npm install
cp .env.example .env
# .env 内の GEMINI_API_KEY を設定（必要に応じて DASHBOARD_PASSWORD も設定）
npm run dev
```
