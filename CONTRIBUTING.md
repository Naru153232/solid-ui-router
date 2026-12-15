# 開発ガイド

Node.js 24 と npm を使用します。リポジトリを取得したら、ルートで次のコマンドを実行してください。

```sh
npm ci
npm run check
```

`check` は型チェック、Vitest と jsdom によるテスト、ES モジュール・型定義・CSS のビルドを順番に実行します。テストだけを実行する場合は `npm test` を使います。

## ファイルの役割

| 場所 | 役割 |
| --- | --- |
| `src/index.ts` | 利用者に公開する API |
| `src/router.tsx` | 遷移先を決め、準備が完了した画面とパラメータを反映 |
| `src/routeRegistration.tsx`, `src/store.ts` | ページ、レイアウト、オーバーレイの登録と解除 |
| `src/history.ts`, `src/match.ts`, `src/utils.ts` | 履歴の更新、URL の照合、パスの正規化 |
| `src/routeTransition.ts` | 事前読み込み、重複リクエストの共有、古い結果の破棄 |
| `src/routeView.tsx`, `src/styles.module.css` | 画面、読み込み中の表示、再試行ボタン |
| `tests/` | 画面遷移とライフサイクルの回帰テスト |

## 変更の確認

不具合の修正では、再現する URL と操作手順をテストに加えてください。遷移処理を変更した場合は、読み込み中に別の画面へ移ったとき、戻る操作をしたとき、親ページを維持したときの挙動も確認してください。

## 配布物をアプリで試す

`npm pack` はビルド後に配布用の `.tgz` を生成します。SolidJS アプリのディレクトリで `npm install /path/to/solid-overlay-router-0.1.0.tgz` のように実際のパスを指定し、README の例を試せます。生成される `dist/` と `.tgz` はコミット対象外です。
