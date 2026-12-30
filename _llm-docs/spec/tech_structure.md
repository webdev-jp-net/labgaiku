# 技術構成（Tech Structure）

## フロントエンド

- Next.js 16 App Router
- React 19 + TypeScript
- SCSS Modules（グローバルスタイルは`src/styles/index.scss`）
- 認証: NextAuth.js v4（Google OAuth）
- データ取得: microCMS（`interview`コンテンツ）

## 主要ライブラリ

- `microcms-js-sdk`: microCMSクライアント
- `isomorphic-dompurify`:本文HTMLのサニタイズ、整形と目次生成のためのDOMへの変換
- `budoux`:日本語の文節分割
- `dayjs`:開催日の`YYYY年M月D日`整形
- `jotai`:コンポーネント間で共有する状態の管理
- `lucide-react`:アイコン

## ディレクトリ概要

- `src/app`: App Routerページ・レイアウト
- `src/components`:共通レイアウトコンポーネント（`layout/`）
- `src/lib`: APIクライアント・権限判定・サニタイズ・日付整形
- `src/styles`:グローバルSCSS/変数
- `_llm-docs`:ドキュメント一式

## 環境変数

- `NEXTAUTH_URL`, `NEXTAUTH_SECRET`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `MICROCMS_SERVICE_DOMAIN`, `MICROCMS_API_KEY`（サーバー専用、`NEXT_PUBLIC_`プレフィックスを付けない）
- `MICROCMS_PREVIEW_SECRET`（microCMS画面プレビューURLに含めるトークン。サーバー専用）

## 補足

- Vercelの実行環境はESM専用パッケージの`require()`に対応しないため、`isomorphic-dompurify`と`jsdom`は`next.config.mjs`の`transpilePackages`でビルドに含める
- バックエンド／DBは持たず、コンテンツ取得はmicroCMSのみ
