---
title: "ViewerのColor InspectorでRGBとAlphaを数値で確認する"
description: "単色のテスト画像を使い、Viewerの画素情報から色と透明度を別々に確認する。"
doc_type: recipe
verification: partial
aliases: [Color Inspector, Subview, 画素値, RGBA, ピクセル値]
concepts: [viewer, observation, alpha, image-data]
patterns: [last-good-first-bad]
nodes: [Background]
tasks: [inspect-output, debug, compare]
prerequisites: [node-graph]
level: foundation
product_scope: fusion
suite_surfaces: [fusion]
updated: "2026-12-01"
---

# ViewerのColor InspectorでRGBとAlphaを数値で確認する

## 作るもの

Viewerで色を見ながら、カーソル位置のRGBとAlphaを数値で読める状態にします。半透明の画素を調べたいときや、色補正の前後で透明度まで変わっていないか確認したいときに使えます。

## 必要なもの

- 検証用のCompositionとBackgroundノード1個。
- 2D Viewer。既存の制作Graphを変更する必要はありません。

## 手順

### 1. 不透明なテスト画像を作る

BackgroundのTypeをSolid Colorにし、赤みのある単色を設定します。ColorのAlphaは1にします。Backgroundの出力を直接Viewerに表示し、フレームを固定します。

~~~text
Background1 ──→ 2D Viewer
                  └ Color Inspector（画素情報）
~~~

Color Inspectorは表示機能なので、Graph内に追加するノードではありません。

### 2. Color Inspectorを表示する

ViewerのツールバーにあるSubview（小さな補助表示）のメニューを開き、Color Inspectorを選びます。表示が閉じている場合はSubviewボタンで有効にします。Viewer内に画素情報を読むための小さな表示が現れます。

### 3. カーソルを画像の中央へ置く

画像内の中央付近へカーソルを移動し、R・G・B・Aの数値を読みます。まずは十分に広い単色領域を選び、画像の端や操作ハンドル付近を避けます。Aが1付近であれば、不透明な領域を確認できています。

### 4. Alphaだけを変える

Backgroundの色の設定でAlphaを0.5に変更し、同じフレーム・同じ領域をもう一度調べます。必要ならAlphaを0にした場合も比較します。他の色設定やViewerの表示変換は変更しません。

## 期待される結果

| BackgroundのAlpha設定 | 中央の画素で期待するA | 読み方 |
| --- | --- | --- |
| 1 | 1付近 | 不透明 |
| 0.5 | 0.5付近 | 半透明 |
| 0 | 0付近（画素を読み取れる場合） | 透明 |

これは手順を試す際の期待値で、実測値ではありません。画像の精度によって丸めが生じることがあります。透明な領域で数値が読めない場合は、欠落した表示を0とみなさず、まず0.5と1の比較に戻ります。

RGBの数値がAlphaの変更に伴って変わるかどうかは、画像の保持方式や処理条件も関係するため、この表では固定しません。

## なぜこの構成で動くか

Color Inspectorはカーソル位置の画素が持つチャンネルの情報を調べるためのSubviewです。画面上で透明に見えるかどうかだけでなく、Aの数値を確認できるため、色と不透明度を分けて診断できます。

ただし、1画素の値から画像全体の状態は判断できません。半透明の縁を調べる場合は、内側・境界・外側をそれぞれ確認します。[Alphaの基本](../../learn/04-compositing/alpha.md)では、RGBの保持方式と不透明度の違いを説明しています。

## バリエーション

- 色補正の直前と直後のノードを同じViewerで切り替え、同じフレーム・画素位置・表示設定でRGBAを記録する。処理の前後で位置や解像度が変わる場合は、同じ画素位置が同じ被写体を指すとは限らないため、先に対応する領域を確認する。
- ZやUVなどの補助チャンネルを持つ画像では、Color Inspectorにその情報も表示されることがある。実際に画像が持っているチャンネルを確認する用途に使う。[補助Channel / AOV](../../learn/02-data/auxiliary-channels.md)も参照。

## うまくいかないときの確認

| 症状 | 確認すること |
| --- | --- |
| Color Inspectorが表示されない | Subviewが有効か、種類がColor Inspectorか、対象が2D画像かを確認する。 |
| 期待したAにならない | 表示中のノード、フレーム、カーソル位置、BackgroundのAlpha設定を確認する。 |
| 数値と見た目の印象が合わない | Viewer LUTや表示チャンネルを確認する。Viewerで読んだRGB値を、そのまま書き出しファイルの数値と同一視しない。 |
| 画素値が場所によって異なる | 輪郭やマスクの境界を避けた単色領域と、境界上を分けて測る。 |

## 関連する考え方・パターン

- [中間結果をViewerで見る](../../learn/01-flow/intermediate-results-viewer.md)
- [Last Good / First Bad](../../patterns/debugging/last-good-first-bad.md)
- [FusionのViewerと最終出力で色が違う](../../troubleshooting/viewer/viewer-color-differs-from-output.md)

## 関連ノード

- [Background](../../nodes/generators/background.md)

## 出典・確認範囲

Blackmagic Design公式 [Fusion 21.1 Reference Manual](https://documents.blackmagicdesign.com/UserManuals/FusionManual.pdf)（2026年9月版）、Chapter 7「Using Viewers」pp.196–198。2026年12月1日に索引化本文からSubviewの表示・種類の選択、Color Inspectorがカーソル位置のチャンネル情報を示すことを照合しました。Backgroundの設定は上記の既存Node Referenceを参照しています。

公式PDFページ画像はサイズ制限で取得できませんでした。Resolve版21.1 Manualの該当箇所、実機での操作・数値、Viewer LUTが数値表示に及ぼす影響、測定精度、OS／Edition差は未検証です。画素値の表は再現時の確認基準であり、実機で得た測定結果ではありません。
