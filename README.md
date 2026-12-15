# solid-overlay-router

SolidJS のページを開いたまま、詳細画面に専用の URL を割り当てられるブラウザ向けルーターです。写真一覧で入力した検索条件を保ちながら、写真の詳細だけを開いたり閉じたりできます。

| URL | 表示 |
| --- | --- |
| `/photos` | 写真一覧 |
| `/photos/42` | 一覧の上に写真 42 の詳細を表示 |
| `/photos/42?tab=info` | 同じ詳細画面でクエリを参照 |

詳細の URL を直接開いた場合も、親の一覧ページを一緒に表示します。

## インストール

SolidJS 1.9 以降の 1.x とブラウザ向けの ES モジュール環境を使用します。React と SSR には対応していません。

```sh
npm install solid-overlay-router
```

npm 公開前に試す場合は、[開発ガイド](https://github.com/Naru153232/solid-overlay-router/blob/main/CONTRIBUTING.md) の手順でローカルパッケージを作成できます。

## 最初のオーバーレイ

SolidJS アプリの `App.tsx` に次の例を貼り付けてください。一覧の入力欄に文字を入れ、詳細を開いてから閉じると、入力内容が残ることを確認できます。

```tsx
import { onMount } from "solid-js";
import {
    Routes, Page, Overlay, navigate, replaceNavigate, useParams, useQueryParams,
} from "solid-overlay-router";
import "solid-overlay-router/styles.css";

function Photos() {
    return (
        <main>
            <h1>写真一覧</h1>
            <label>検索語 <input type="search" /></label>
            <button onClick={() => navigate("/photos/:id", { id: "42" }, { tab: "info" })}>
                写真 42 を開く
            </button>
        </main>
    );
}

function Photo() {
    const params = useParams();
    const query = useQueryParams();
    let dialog!: HTMLDialogElement;

    onMount(() => dialog.showModal());

    return (
        <dialog ref={dialog} aria-labelledby="photo-title"
            onClose={() => replaceNavigate("/photos")}>
            <h2 id="photo-title">写真 {params.id}</h2>
            <p>表示中のタブは {query.tab ?? "preview"} です。</p>
            <button onClick={() => dialog.close()}>閉じる</button>
        </dialog>
    );
}

export default function App() {
    return (
        <Routes initialPath="/photos">
            <Page path="photos" component={Photos}>
                <Overlay path=":id" component={Photo} />
            </Page>
        </Routes>
    );
}
```

`Overlay` が URL と表示を管理し、上の例ではブラウザ標準の `dialog` がフォーカスと Escape キーを扱います。直接リンクから開いた人も一覧へ戻れるよう、閉じるときは `replaceNavigate` を使っています。標準の読み込み・エラー表示の CSS は任意です。

## ルートの定義

アプリに `Routes` を1つ配置してください。ページとパラメータの登録先はアプリ全体で共有されます。

| コンポーネント | 動作 |
| --- | --- |
| `Routes` | `initialPath` を指定すると、ルート URL の `/` を指定先に置き換えます。 |
| `Page` | `path` に一致した `component` を表示します。子のパスは親のパスに連結します。 |
| `Overlay` | 親ページを残して、子の URL に対応するコンポーネントを表示します。 |
| `Layout` | 配下のページを共通のコンポーネントで囲みます。レイアウト内で `props.children` を表示してください。 |
| `Navigate` | マウント時に `href` へ移動します。 |

パスはセグメント単位で照合します。`photos/:id` と `photos/new` のように複数のパターンが一致する場合、後に宣言したものが優先されます。未登録の URL には自動で 404 ページを表示しません。

## 履歴とパラメータ

| 関数 | 用途 |
| --- | --- |
| `navigate(path, params?, query?)` | ルートを起点に移動し、履歴を追加 |
| `replaceNavigate(path, params?, query?)` | ルートを起点に移動し、現在の履歴を置換 |
| `push(path, params?, query?)` / `replace(...)` | 現在のパスを基準に履歴を追加・置換。例として `/photos/view/42` で `replace("view/43")` を呼ぶと `/photos/view/43` になります。 |
| `back()` | ブラウザの履歴を1つ戻す |
| `usePathname()` | クエリを含む現在のパスを取得 |
| `useParams()` / `useQueryParams()` | 表示中の画面のパス引数・クエリを取得 |
| `useIsActive()` | アクティブ状態を返す関数を取得。オーバーレイの表示中、親ページの関数は `false` を返します。 |

更新を追跡するには、`const params = useParams()` として JSX 内で `params.id` を参照します。パス引数は URL エンコードされたままです。クエリで同じキーが複数回指定されると最後の値を使います。

## 読み込み失敗と再試行

遷移先のコンポーネントが `preload()` を持つ場合、読み込みが完了するまで直前の画面とパラメータを維持します。連続して移動したときは最新の遷移だけが反映されます。

失敗時には標準のメッセージと再試行ボタンを表示します。`errorFallback` で表示を差し替えられます。

```tsx
<Routes errorFallback={({ retry }) => (
    <button type="button" onClick={retry}>読み込みに失敗しました。再試行する</button>
)}>
    <Page path="/photos" component={Photos} />
</Routes>
```

`retry` は事前読み込みを再度試みます。失敗した Promise をコンポーネントが保持している場合、ページの再読み込みが必要なことがあります。描画中の例外には SolidJS の `ErrorBoundary` を使用してください。

## 配信と開発

直接リンクや再読み込みに対応するため、配信サーバーでアプリの各 URL に同じ `index.html` を返すよう設定してください。

- [開発ガイドとテスト手順](https://github.com/Naru153232/solid-overlay-router/blob/main/CONTRIBUTING.md)
- [MIT License](https://github.com/Naru153232/solid-overlay-router/blob/main/LICENSE)
