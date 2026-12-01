---
title: "ViewerのImage Infoで解像度・ピクセル縦横比・色深度を確認する"
description: "BackgroundとResizeの出力をImage Infoで比較し、見た目では判断できない画像形式を確認する。"
doc_type: recipe
verification: partial
aliases: [Image Info, Subview, 画像情報, 解像度, Pixel Aspect, Color Depth]
concepts: [viewer, observation, resolution, image-data]
patterns: [last-good-first-bad]
nodes: [Background, Resize]
tasks: [inspect-output, debug, compare]
prerequisites: [node-graph]
level: foundation
product_scope: fusion
suite_surfaces: [fusion]
updated: "2026-12-01"
---

# ViewerのImage Infoで解像度・ピクセル縦横比・色深度を確認する

## 作るもの

FusionのViewerにImage Infoを表示して、表示中の画像の幅と高さ、ピクセル縦横比、色深度を確認します。Resizeを通す前後で画像の寸法が変化したか、見た目ではなく画像情報から判断できるようにします。

## 必要なもの

- 検証用のComposition、BackgroundとResizeを各1個。
- 2D Viewer。外部素材や書き出しファイルは不要です。

## 手順

### 1. 基準になる画像を作る

BackgroundのImageタブでUse Frame Format Settingsを無効にし、Widthを1920、Heightを1080に設定します。Pixel Aspectは1:1とし、色は任意の不透明な単色にします。Depthの現在値を控えます。

~~~text
Background1 ──→ Resize1
   1920×1080      960×540
      A              B
~~~

まずAのBackgroundをViewerに表示します。検証中はフレームを固定してください。

### 2. Image Infoを表示する

ViewerのツールバーにあるSubview（補助表示）ボタン横のメニューを開き、Image Infoを選びます。閉じている場合はSubviewボタンで表示を有効にします。

Image Infoは、画像の上部にフレームサイズ、Pixel Aspect、Color Depthを示す表示です。ノードを追加して画像を加工する機能ではありません。

表示された3項目を控え、寸法が1920×1080、Pixel Aspectが正方形ピクセルに相当する値か確認します。色深度はBackgroundのDepth設定と照合します。

### 3. Resizeの出力を調べる

Backgroundの出力をResizeの画像入力へ接続します。ResizeのAuto Resolutionを無効にし、Widthを960、Heightを540に設定します。元と同じ16:9の比率にし、Change Pixel Aspectは無効のままとします。

同じViewerへBのResizeを表示してImage Infoを読み直します。表示倍率が自動で変わる場合でも、まず寸法の数値で比較してください。

### 4. 表示倍率だけを変える

Resizeの設定を変えずにViewerの拡大率を変更し、Image Infoの寸法をもう一度確認します。画面上で大きく見えることと、画像そのものの画素数が増えることを区別します。

## 期待される結果

| 観察対象 | 期待する画像寸法 | 確認する項目 |
| --- | --- | --- |
| Background | 1920×1080 | 基準のPixel Aspectと色深度 |
| Resize | 960×540 | Pixel Aspectと色深度も改めて読み取る |
| ResizeをViewerで拡大表示 | 960×540 | 表示倍率と画像寸法を区別する |

表は設定に基づく期待値であり、実機の測定結果ではありません。プロキシなどの処理条件が異なる場合は、実際の表示を記録して条件をそろえます。Resize後の色深度については、特定の値を前提にしません。

## なぜこの構成で動くか

Resizeは画像のピクセル寸法を変更するノードです。一方、Viewerの拡大操作は観察のための表示操作です。Image Infoを使うと、見た目が似ていても両者を分けて確認できます。

ピクセル縦横比は一つの画素の形に関する値で、画像全体の縦横比とは別です。色深度は画像の数値表現に関する情報であり、その画像が実際に何段階の色を使っているか、撮影素材や書き出しコーデックが何bitかを直接証明するものではありません。

## バリエーション

- Backgroundを直接Viewerに表示した状態で、ImageタブのDepthだけを変更し、Image Infoの色深度を比較する。選択可能な項目や表記は実際の環境で確認する。単色の見た目が同じでも、数値表現の形式は異なり得る。
- 既存Graphの合成やリサイズの前後を同じViewerで切り替え、3項目を記録する。寸法の変化を見つけたら、その前後のノードへ調査範囲を絞る。
- 画像形式ではなく特定の画素のRGBやAlphaを確認したい場合は、[Color Inspector](./inspect-rgba-with-color-inspector.md)を使う。

## うまくいかないときの確認

| 症状 | 確認すること |
| --- | --- |
| Image Infoが出ない | 2D画像を表示しているか、Subviewが有効か、種類がImage Infoかを確認する。 |
| Backgroundの寸法が指定と違う | Use Frame Format Settings、表示中のノード、フレーム、プロキシなどの処理条件を確認する。 |
| Resize後も寸法が変わらない | Resizeが画像に接続されているか、表示中のノード、Auto Resolution、WidthとHeightを確認する。 |
| 色深度の表示が期待と異なる | まずBackgroundのDepthと直接出力を照合し、その後に処理途中のノードを順番に調べる。 |
| ViewerとEditページで寸法や見え方が異なる | [解像度が一致しない場合の診断](../../troubleshooting/position-size-resolution/resolution-does-not-match.md)へ進む。 |

## 関連する考え方・パターン

- [中間結果をViewerで見る](../../learn/01-flow/intermediate-results-viewer.md)
- [Last Good / First Bad](../../patterns/debugging/last-good-first-bad.md)

## 関連ノード

- [Background](../../nodes/generators/background.md)
- [Resize](../../nodes/transform/resize.md)

## 出典・確認範囲

Blackmagic Design公式 DaVinci Resolve 21.1 Reference Manual（2026年9月版）を2026年12月1日に索引化本文から照合しました。

- Chapter 68「Using Viewers」pp.1464–1466：Subviewの表示・種類の選択、Image Infoの表示項目。
- Chapter 103「Generator Nodes」pp.2401–2402：Imageタブの解像度、Pixel Aspect、Depth、Use Frame Format Settings。
- Chapter 120「Transform Nodes」pp.2873–2875：Resizeの画像入力、寸法変更、Auto Resolution、Change Pixel Aspect。

公式PDFのページ画像、実機での表示位置・正確なラベル、数値・色深度表記、プロキシ時の挙動、OS・Edition差は未検証です。表は再現時の判定基準であり、観測済みの実機結果ではありません。
