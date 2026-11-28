# バイクができるまで

設計から出荷まで、バイク1台ができるまでを工学の目で見学する Web コンテンツです。
架空の工場「PLANT No.07」を舞台に、各工程を3つの深さ（見る／理解する／現場の目）で解説します。

## 技術スタック

| 役割 | 技術 |
|---|---|
| サイト生成 | Astro（静的出力）|
| 記事 | MDX + Content Collections（`src/content.config.ts` でスキーマ管理）|
| UI 部品 | React 19 + TypeScript |
| 3D | Three.js + react-three-fiber + drei |
| スタイル | Tailwind CSS v4 + CSS 変数（`src/styles/global.css`）|
| 数式 | KaTeX（ビルド時に HTML 化。`<Tex>` コンポーネント）|
| リント・整形 | Biome |
| デプロイ | GitHub Actions → GitHub Pages |

## 開発

Node.js 22 以上と pnpm が必要です。

```powershell
pnpm install
pnpm dev        # http://localhost:4321
pnpm build      # dist/ に静的サイトを出力
pnpm lint       # Biome でチェック
pnpm format     # Biome で整形
```

## ディレクトリ構成

```
src/
  data/areas.ts            工場のエリア・工程一覧（マップ・ナビ・分解ビューの元データ）
  content/processes/*.mdx  工程ページ（1ファイル = 1工程）
  components/
    Depth.astro            深さレベル付きブロック
    Tex.astro              数式
    Figures.astro          「数字で見る」カード
    PressAnimation.astro   SVG アニメーション例
    Quiz.tsx               ミニクイズ（全問正解で見学スタンプ）
    sim/                   シミュレーター
    three/                 3D コンポーネント
  pages/
    index.astro            トップ
    map/                   工場マップ
    parts/                 3D 分解ビュー
    process/[slug].astro   工程ページのテンプレート
```

## 工程ページの追加方法

1. `src/content/processes/<slug>.mdx` を作る（`tank-press.mdx` をひな形に）。
2. フロントマター（`title`, `area`, `process`, `lead`, `subjects`, `departments`, `references`）を埋める。
   抜けがあるとビルドが失敗します。
3. `src/data/areas.ts` の該当工程に `slug: '<slug>'` を追加する。マップと分解ビューにリンクが出ます。

本文では、`<Depth level={1|2|3}>` で深さごとにブロックを分けます。

## デプロイ（GitHub Pages）

1. GitHub に public リポジトリを作り、このフォルダを `main` ブランチに push します。
2. リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にします。
3. `main` に push すると `.github/workflows/deploy.yml` がビルドと公開を行います。
   - PR ではビルドとリントのみ実行します（公開はしません）。
   - Actions の画面から手動で再デプロイすることもできます（workflow_dispatch）。

公開 URL は `https://<ユーザー名>.github.io/<リポジトリ名>/` です。
サブパスは `actions/configure-pages` から自動で渡されます（`BASE_PATH` 環境変数）。
サイト内リンクは必ず `src/lib/url.ts` の `url()` を通してください。

## コンテンツについて

- 工場・車種は架空です。特定メーカーの工場や製品を再現したものではありません。
- 数値は一般的な目安です。公開前に出典の確認や専門家のレビューを推奨します。
