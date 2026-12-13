# 投票所まで何分

香川県高松市で、投票所の閉鎖による移動への影響を考えるための比較ツールです。各比較は投票所を仮に1か所閉じた場合の試算です。どの投票所についても、高松市が閉鎖を計画・検討していることや、実際の閉鎖案を示すものではありません。

## 使う人向け

### 公開先と使い方

GitHub Pages の公開先は [投票所まで何分](https://driedsandwich.github.io/polling-access-lab/) です。徒歩のみと徒歩＋直通バスで、片道時間の分布や基準を超える人数を比べられます。第1〜71投票区のうち、市の一覧で投票所欄が「―」の第54区を除く70区が対象です。

収録版の既定条件（徒歩＋直通バス、片道20分超）では、現状で推計53,075人が基準を超え、推計493人が経路未算定です。2020年国勢調査の65歳以上の公表人口115,270人のうち、推計115,019人を投票区に配分し、配分できなかった251人を集計外としています。

1. 「閉鎖する投票所」を指定します。
2. 直線距離が近い5候補から代替先を選び、「変更案を比較」を押します。
3. 片道基準（15・20・30分）や移動手段を変更すると、適用中の案を同じ条件で比べられます。「取り消す」で閉鎖案が解除されます。

自分の住所の投票区は、市の投票所案内と入場券をご確認ください。画面の操作は同じサイトの静的 JSON を読みます。Cookie、解析、CDN、外部地図タイルは使用しません。[高松市の投票所案内](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.html)

### 試算の方法と限界

- 徒歩は小地域のポリゴン面積重心から施設の代表点までの直線距離を1.3倍し、時速3 kmで換算します。異なる主要陸地を結ぶ徒歩は未算定。境界外の点は最も近い主要陸地に寄せて判定します。面積重心は住居の位置を示すものではなく、海や山などに落ちることがあります。
- 対象日は代表の日曜2026年12月13日。7:00以降に出発し、会場に10分滞在して19:00までに帰れる候補のうち、最短の行きの時間を採用します。バスは各端で片側徒歩12分以内、ことでんバスの直通便。同じ日に徒歩・バスを行き帰りで組み合わせることができます。時刻表に合わせて出発し、家での待ち時間や遅延は片道時間に加えません。収録ダイヤの有効期限は2027年3月31日。
- 国勢調査2020の65歳以上の公表人口を小地域名で照合します。投票区が重なる53照合単位は区数で均等配分し、1人未満の端数分の人数を区番号の小さい順に配ります。町全体の公表合計を使う7件は下位境界を面積でまとめた重心を用います。下位小地域ごとの投票区対応、番地内の人口分布と2020年以降の町域変動は未確認です。公表値が数値でない行や対応未確認の行は補完しません。秘匿値は逆算しません。
- 片道の基準とちょうど同じ時間は基準以内。前後とも算定できる人について「新たに基準を超える人口」と「超過を解消」を数えます。新たに経路が未算定になった人口や集計外の人口は別に表示します。分布は経路が算定できた住民の人口加重による最小・中央値・90パーセンタイル・最大です。
- 車、鉄道、船、乗り換え、バリアフリー、坂道、道路の実測、入場券の住所検索、候補施設の収容力、複数同時閉鎖、任意地点への移設、投票率への影響は対象外です。2026年時点の選挙人名簿登録者数や個別住民の実際の所要時間は未確認です。利便性を検討するための比較として使ってください。

### 読み取り API と MCP

[公開 API の入口](https://driedsandwich.github.io/polling-access-lab/api/v1/index.json) の相対パスは、索引ファイルの URL を基準に解決します。投票所は `polling-places.json`、現状は `districts.json`、閉鎖案は `closure/<投票区ID>.json`、計算条件は `assumptions.json`。条件は JSON の `walk` または `bus_walk` と、`15`・`20`・`30` のキーで選択できます。API の全応答に収録版、出典、条件、根拠 ID が入ります。[OpenAPI 3.1](https://driedsandwich.github.io/polling-access-lab/openapi.json)・[AI 向けの利用案内](https://driedsandwich.github.io/polling-access-lab/llms.txt)

MCP は `node mcp/server.mjs` で起動し、同梱データを読み、画面・API と同じ関数を使います。接続方法と呼び出し項目は [MCP の説明](mcp/README.md) を参照してください。

### 出典と利用条件

- 高松市「投票所一覧」／高松市オープンデータ利用規約・CC BY 4.0。投票区ID、施設名と座標を抽出し、第63区を補正する加工をしました。[データセット](https://opendata.smartcity-takamatsu.jp/ckan/dataset/polling_place_list)・[CSV](https://opendata.takamatsu-fact.com/polling_place_list/data.csv)・[利用規約](https://opendata.smartcity-takamatsu.jp/odp/tos/)
- 高松市「図書館」／高松市オープンデータ利用規約・CC BY 4.0。第63区の投票所の代表点として国分寺図書館の座標を抽出・加工しました。[データセット](https://opendata.smartcity-takamatsu.jp/ckan/dataset/library)・[利用規約](https://opendata.smartcity-takamatsu.jp/odp/tos/)
- 高松市「投票区・投票所一覧表」令和8年8月版／高松市公式サイト「著作権について」。区域欄を手元で人口配分の入力に加工しました。PDF 固有のオープンライセンス表示は確認できませんでした。[PDF](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.files/202608itiran.pdf)・[市公式サイトの著作権欄](https://www.city.takamatsu.kagawa.jp/homepage/thissite.html)
- 総務省統計局「令和2年国勢調査 小地域集計 第3表（香川県）」／e-Stat 利用規約。高松市の65歳以上人口を抽出し、投票区別の推計に加工しました。[原表](https://www.e-stat.go.jp/stat-search/files?layout=dataset&stat_infid=000032163635)・[利用規約](https://www.e-stat.go.jp/terms-of-use)
- 総務省統計局・統計GIS「令和2年国勢調査 町丁・字等別境界（高松市）」／e-Stat 利用規約。境界を面積重心の計算に使い、試算用に加工しました。[統計GIS](https://www.e-stat.go.jp/help/data-definition-information/download)・[利用規約](https://www.e-stat.go.jp/terms-of-use)
- ことでんバス株式会社「GTFS-JP」／CC BY 4.0。公式配布の時刻表と停留所の位置を経路計算・地図表示用に加工しました。[事業者の公開ページ](https://www.kotoden.co.jp/publichtm/gtfs/index.html)
- 国土交通省「国土数値情報（行政区域データ）2026年版」／CC_BY_4.0。高松市の行政界を抽出し、地図表示用に簡略化する加工をしました。[データの説明](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html)・[利用規約](https://nlftp.mlit.go.jp/ksj/other/agreement.html)

市のオープンデータ「投票所一覧」は70区を収録しており、配布版のうち69区で施設名・座標が CSV と一致します。第63区の CSV は旧会場「国分寺中学校体育館」のため、市公式案内と PDF にある「国分寺図書館研修展示室」を採用し、座標はオープンデータ「図書館」の施設代表点を使いました。[投票所 CSV](https://opendata.takamatsu-fact.com/polling_place_list/data.csv)・[市の投票所案内](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.html)・[図書館データ](https://opendata.smartcity-takamatsu.jp/ckan/dataset/library)

PDF の区域欄から配布するのは人口・所要時間の統計推計です。区域欄の原文や、町字・番地範囲の転記は配布物に含めていません。利用条件の原文引用と第63区の出典の詳細は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) に記載しています。

## 再現と開発

### 手元で起動・GitHub Pages に配信

Node.js 20以上で、リポジトリのルートから `node scripts/serve.mjs` を実行し、表示された URL を開きます。同梱の静的データで動きます。

GitHub の **Settings → Pages → Source** で **GitHub Actions** を選びます。`main` への push または Actions の手動実行で、`site/` が配信されます。[GitHub Pages の公開元設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

### 同梱データで再生成・試験

```sh
npm ci
npm run build
npm test
npm run typecheck
npm run check:pages
```

- `npm run build` は同梱の投票区集計から静的 API と OpenAPI を再生成します。
- `npm run check:pages` は `site/` を `/polling-access-lab/` 配下で配信し、入口・API・モジュールなどの応答、公開 URL の設定値、欠番や深い誤 URL からの復帰を検査します。
- Chromium と日本語フォントを用意すると、`npm run screens -- --check-only` で画面の計測と操作試験ができ、`submission/screens/check.json` が更新されます。続けて `npm run submission` を実行すると、提出用の数値と図を更新します。
- バス検索部品を実運行データで検証するには、`bash packages/transit-core/scripts/fetch-data.sh` で伊賀市コミュニティバスと三重交通の時刻表を取得し、`npm run test:iga` を実行します。この試験も提出記録に含める場合は `npm run submission -- --include-iga` を実行します。

### 原本から再計算

- `npm run fetch` は curl で [出典マニフェスト](data/manifests/source-manifest.json) の原本を `.cache/raw/` に取得し照合します。e-Stat の境界 ZIP は格納時刻や図形の順番が変わるため、原本の SHA-256 に加え、小地域コード・図形・座標系定義の内容の SHA-256 を記録します。原本の版を更新する場合は変更を照合し、`npm run fetch -- --refresh` を実行して参照用 CSV も対応する版に更新します。
- `npm run calculate` には、PDF の区域欄に対応する手元の入力が必要です。市の利用条件に従って用意した UTF-8 CSV を `_private_inputs/districts_takamatsu.csv` に置きます。ヘッダーは `投票区,投票所,町字,番地の範囲,出典URL,版`、1行につき投票区と町字の組を1件とし、第54区は除きます。番地範囲は人口配分に使いません。

試験結果とデータ件数は [提出用の数値](submission/facts.json) に、画面の検証記録と説明図は `submission/` に収録しています。
