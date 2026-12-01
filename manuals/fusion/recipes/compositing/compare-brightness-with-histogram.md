---
title: "ViewerのHistogramで単色とグラデーションの明るさの分布を比べる"
description: "同じBackgroundから作った単色と明暗グラデーションを、ViewerのHistogramで比較する。"
doc_type: recipe
verification: partial
aliases: [Histogram, ヒストグラム, Subview, 明暗分布]
concepts: [viewer, observation, image-data]
patterns: [last-good-first-bad]
nodes: [Background]
tasks: [inspect-output, compare, debug]
prerequisites: [node-graph]
level: foundation
product_scope: fusion
suite_surfaces: [fusion]
updated: "2026-12-01"
---

# ViewerのHistogramで単色とグラデーションの明るさの分布を比べる

## 作るもの

画像内に暗い画素や明るい画素がどの程度含まれているかを、ViewerのHistogram（ヒストグラム）で比較します。色補正や合成の前後で、明暗の分布が変わったかを確認するための練習です。

## 必要なもの

- 検証用のComposition、Backgroundノード1個。
- 2D Viewer。入力素材や書き出しは不要です。

## 手順

### 1. 灰色の単色画像を作る

BackgroundのTypeをSolid Colorにし、R・G・Bを同じ値（例：0.25）、Alphaを1に設定します。Backgroundを直接Viewerに表示し、フレームを固定します。解像度は途中で変更しません。

### 2. Histogramを表示する

ViewerのSubviewボタン横にあるメニューからHistogramを選びます。表示されなければSubviewボタンを押して有効にします。Histogramを調べるために別のノードを追加する必要はありません。

~~~text
Background1 ──→ 2D Viewer
                  └ Histogram（Subview）
~~~

横方向は暗部から明部への値の違い、縦方向はその値を持つ画素の数を表します。現在の単色画像の分布を確認しておきます。

### 3. 横方向のグラデーションに変える

同じBackgroundのTypeをHorizontalに変更し、左右の色をそれぞれ暗い灰色（RGB各0.25）と明るい灰色（RGB各0.75）にします。両端のAlphaは1に保ちます。

同じViewer・フレーム・表示設定でHistogramをもう一度観察します。

## 期待される結果

| 画像 | Histogramで期待する変化 |
| --- | --- |
| 暗めの単色 | 限られた値の範囲へ画素が集中する |
| 暗い灰色から明るい灰色へのグラデーション | 中間の値にも画素が分布し、横方向の分布が広がる |

この表は入力画像の構成から予測した結果です。グラフの厳密な位置や高さ、RGBの表示方式、分布の平坦さは実測していません。画面上でのグラフの高さだけから画素数の比率を断定しないでください。

## なぜこの構成で動くか

Histogramは画像の値の出現頻度を可視化します。単色画像では値の種類が限られ、グラデーションでは中間の値が生まれます。

ただし、Histogramだけでは暗い画素が画像のどこにあるかは分かりません。Viewerの画像表示と組み合わせて確認します。[中間結果をViewerで見る](../../learn/01-flow/intermediate-results-viewer.md)と同じ考え方で、合成の途中にも適用できます。

## バリエーション

- Horizontalを維持したまま左右の色だけを交換します。画像の明暗の位置は逆になりますが、同じ値の分布であればHistogramも同じになるはずです。これは原理に基づく予測であり、実機結果ではありません。
- 制作中の色補正の直前と直後を同じViewerに順番に表示し、明暗の分布を比べます。フレーム、解像度、表示設定を揃えます。
- 特定の場所のRGBを確認したい場合は、[Color Inspector](./inspect-rgba-with-color-inspector.md)を使います。

## うまくいかないときの確認

| 症状 | 確認すること |
| --- | --- |
| Histogramが見えない | 2D画像を表示しているか、Subviewが有効か、選択した種類がHistogramかを確認する。 |
| 単色とグラデーションで差が見えない | 表示しているノード、BackgroundのType、左右の色が異なるかを確認する。 |
| 画面の見た目と分布が一致しない | Viewer LUTや表示チャンネルの条件を確認する。Histogramと書き出しファイルの値が一致すると仮定しない。 |
| 分布の端に画素が集中する | それだけで元の画像がクリップしているとは断定せず、入力と処理後の両方を観察する。浮動小数点画像では通常の表示範囲外の値も考慮する。 |

## 関連する考え方・パターン

- [Last Good / First Bad](../../patterns/debugging/last-good-first-bad.md)
- [FusionのViewerと最終出力で色が違う](../../troubleshooting/viewer/viewer-color-differs-from-output.md)

## 関連ノード

- [Background](../../nodes/generators/background.md)

## 出典・確認範囲

Blackmagic Design公式 [DaVinci Resolve 21.1 Reference Manual](https://documents.blackmagicdesign.com/UserManuals/DaVinci_Resolve_21.1_Reference_Manual.pdf)（2026年9月版）、Chapter 68「Using Viewers」pp.1464–1467。2026年12月1日にLibrary内の公式Manualの索引化本文から、Subviewの選択・表示方法、Histogramの軸と分布、浮動小数点画像の範囲外の値に関する記述を確認しました。Backgroundの設定は既存のNode Referenceを参照しています。

実機でのグラフ表示・画素数、Viewer LUTやRoIがHistogramに及ぼす影響、グラフの表示範囲・正規化、PDFページ画像、OS・Edition差は未検証です。
