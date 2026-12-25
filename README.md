# yako ポートフォリオ

**https://yako123456.github.io/portfolio/**

[![駅名標の形をした「ポートフォリオ」の看板](images/ogp.png)](https://yako123456.github.io/portfolio/)

公開している3つの作品を紹介するサイトです。

| | 作品 | 内容 | ソースコード |
| --- | --- | --- | --- |
| W01 | [行ける駅を探す](https://yako123456.github.io/train-map/) | 駅と分数を入れると、電車で行ける駅を地図に表示するWebアプリ | [train-map](https://github.com/yako123456/train-map) |
| W02 | [落ち物ゲー](https://yako123456.github.io/otimono/) | キーボードやタッチで遊ぶ、練習向けのリズムゲーム | [otimono](https://github.com/yako123456/otimono) |
| W03 | [見守りネットワーク](https://mimamori-demo.onrender.com/) | Raspberry Piとつながる介護支援Webアプリ（デモ版） | 非公開 |

## 作り

サイト全体を1本の路線に見立て、作品の見出しを駅名標、使った技術を停車駅案内、プロフィールをきっぷの形にしています。

- HTML / CSS / JavaScript だけで作った静的サイト。ビルドはありません
- ダークモード、スマートフォン、印刷（A4・5ページ）に対応
- スクロールと画像の傾きは、マウスで操作している人にだけ付けています。動きを減らす設定の人やスマートフォンでは、ライブラリも読み込みません
- 見守りネットワークのデモは無料サーバーで動いていて、しばらく使われないと止まります。待ち時間を減らすため、作品の紹介を読み進めた時点で先に起動させています

| ファイル | 役割 |
| --- | --- |
| `index.html` / `style.css` / `script.js` | サイト本体 |
| `images/` | 作品の画面、共有用カード、アイコン |
| `tools/capture.mjs` | 画像を作り直すスクリプト |
| `tools/ogp.html` | 共有用カードの元になるページ |

## 手元で動かす

```sh
python -m http.server 8010
```

http://localhost:8010 を開きます。

画像の作り直しには、このリポジトリの隣に [train-map](https://github.com/yako123456/train-map)（Playwright を借ります）と、見守りネットワークのリポジトリが必要です。

```sh
node tools/capture.mjs            # 全部
node tools/capture.mjs w01 ogp    # 一部だけ（w01 / w02 / w03 / ogp / icon）
```

## 使っているもの

- 作品の画面に写っている地図: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- 同じく鉄道データ: 「[国土数値情報（鉄道データ）](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html)」（国土交通省）を加工して作成（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)）
- 書体: [BIZ UDPゴシック](https://fonts.google.com/specimen/BIZ+UDPGothic)、[Overpass](https://fonts.google.com/specimen/Overpass)（SIL Open Font License）
- 動き: [Lenis](https://github.com/darkroomengineering/lenis)、[Atropos](https://github.com/nolimits4web/atropos)（MIT License）
