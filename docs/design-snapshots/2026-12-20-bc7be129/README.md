# ブルーグレー版のデザイン記録

2026年12月20日に Pencil MCP で取得した `design/yomzoy.pen` の指定8画面と実装メモ。

元ファイルの SHA-256 は `bc7be1295d1791feb77571bad2ab3a0c353e5892290ae36562d4a3b13cd1e1f9`。実装前の main は `b422bf8`。

| 画面 | 画像 | ノード | 実装メモ |
|---|---|---|---|
| 01 計測前 | [PNG](IEOao.png) | [IEOao](IEOao.json) | [Z6HhL](Z6HhL.json) |
| 02 計測中 | [PNG](kLBL6.png) | [kLBL6](kLBL6.json) | [kuMAQ](kuMAQ.json) |
| 03 一時停止中 | [PNG](l1j1dL.png) | [l1j1dL](l1j1dL.json) | [NmUEj](NmUEj.json) |
| 04 読書記録 | [PNG](bAlOR.png) | [bAlOR](bAlOR.json) | [rqeNn](rqeNn.json) |
| 05 読書記録・三点メニュー | [PNG](l3hAye.png) | [l3hAye](l3hAye.json) | [SVSjH](SVSjH.json) |
| 06 読書記録・記録のない週 | [PNG](srE7e.png) | [srE7e](srE7e.json) | [sXnDG](sXnDG.json) |
| 07 読書記録・検索開始 | [PNG](S03Elg.png) | [S03Elg](S03Elg.json) | [NTA6Z](NTA6Z.json) |
| 08 読書記録・検索結果 | [PNG](XvHFx.png) | [XvHFx](XvHFx.json) | [njWc9](njWc9.json) |

## 次回の比較方法

同じ ID を Pencil MCP の Get で取得し、変数とインスタンスを展開する。各 JSON は訪問順に1ノード1行で、プロパティ名をソートしている。階層は depth、親を基準とする描画範囲は bounds に記録し、children とパスの geometry は省略した。画像素材は相対パスで参照する。

次の版を別ディレクトリに保存し、対応する JSON を `git diff --no-index` で比較する。ID ごとの属性と並び順を確認し、見た目は TakeScreenshot の detail 画像で照合する。長辺が1440pxを超える画面は縮小されるため、寸法は JSON の値を使う。
