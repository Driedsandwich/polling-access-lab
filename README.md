# 投票所まで何分

`polling-access-lab` は、香川県高松市の選挙管理委員会・議会・住民が、投票所を閉じる案を比較するための試算です。1か所を閉じ、その投票区を代替の投票所へ移す場合に、徒歩のみと徒歩＋直通バスで片道時間の分布や基準超過人口がどう変わるかを表示します。市の一覧の第1〜71区のうち、原表が「―」の第54区を除いた70区を対象とします。

収録版の既定条件（徒歩＋直通バス、片道20分超）では、現状で53,075人が基準超過、493人が経路未算定です。65歳以上の公表値115,270人のうち、115,019人を投票区に配分し、251人を集計外として表示します。これらは2020年人口を用いた推計です。

## 画面を開く

公開先は [投票所まで何分](https://driedsandwich.github.io/polling-access-lab/) です。GitHub の **Settings → Pages → Source** で **GitHub Actions** を選ぶと、`main` への push または Actions の手動実行で `site/` を配信します。[GitHub Pages の公開元設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

ローカルではリポジトリで `node scripts/serve.mjs` を実行し、表示された URL を開きます。審査用の公開期間は2027年2月21日までを想定しています。本応募フォームの実行サイト条件は依頼に記載の文言に従いました。フォーム原文は一般公開ページでは未確認。公開募集要領には「作品本応募：2026年12月27日(日) 23:59 まで」とあります。[募集要領](https://urbandata-challenge.jp/udc2026_entry)・[本応募方法の告知](https://urbandata-challenge.jp/news/2026apply)

1. 「閉鎖する投票所」を指定します。
2. 直線距離が近い5候補から代替先を選び、「変更案を比較」を押します。
3. 片道基準（15・20・30分）や移動手段を変更すると、適用中の案を同じ条件で比べられます。「取り消す」で閉鎖案が解除されます。

自分の住所の投票区は、市の投票所案内と入場券をご確認ください。画面の操作は同じサイトの静的 JSON を読みます。Cookie、解析、CDN、外部地図タイルは使用しません。[高松市の投票所案内](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.html)

## 試算の方法と限界

- 徒歩は小地域のポリゴン面積重心から施設の代表点までの直線距離を1.3倍し、時速3 kmで換算します。異なる主要陸地を結ぶ徒歩は未算定。境界外の点は最も近い主要陸地に寄せて判定します。面積重心は住居の位置を示すものではなく、海や山などに落ちることがあります。
- 対象日は代表の日曜2026年12月13日。7:00以降に出発し、会場に10分滞在して19:00までに帰れる候補のうち、最短の行きの時間を採用します。バスは各端で片側徒歩12分以内、ことでんバスの直通便。同じ日に徒歩・バスを行き帰りで組み合わせることができます。時刻表に合わせて出発し、家での待ち時間や遅延は片道時間に加えません。収録ダイヤの有効期限は2027年3月31日。
- 国勢調査2020の65歳以上の公表人口を小地域名で照合します。投票区が重なる53照合単位は区数で均等配分し、1人未満の端数分の人数を区番号の小さい順に配ります。町全体の公表合計を使う7件は下位境界を面積でまとめた重心を用います。下位小地域ごとの投票区対応、番地内の人口分布と2020年以降の町域変動は未確認です。公表値が数値でない行や対応未確認の行は補完しません。秘匿値は逆算しません。
- 片道の基準とちょうど同じ時間は基準以内。前後とも算定できる人について「新たに基準を超える人口」と「超過を解消」を数えます。新たに経路が未算定になった人口や集計外の人口は別に表示します。分布は経路が算定できた住民の人口加重による最小・中央値・90パーセンタイル・最大です。
- 車、鉄道、船、乗り換え、バリアフリー、坂道、道路の実測、入場券の住所検索、候補施設の収容力、複数同時閉鎖、任意地点への移設、投票率への影響は対象外です。2026年時点の選挙人名簿登録者数や個別住民の実際の所要時間は未確認です。利便性を検討するための比較として使ってください。

## 読み取り API と MCP

[公開 API の入口](https://driedsandwich.github.io/polling-access-lab/api/v1/index.json) の相対パスは、索引ファイルの URL を基準に解決します。投票所は `polling-places.json`、現状は `districts.json`、閉鎖案は `closure/<投票区ID>.json`、計算条件は `assumptions.json`。条件は JSON の `walk` または `bus_walk` と、`15`・`20`・`30` のキーで選択できます。API の全応答に収録版、出典、条件、根拠 ID が入ります。[OpenAPI 3.1](https://driedsandwich.github.io/polling-access-lab/openapi.json)・[AI 向けの利用案内](https://driedsandwich.github.io/polling-access-lab/llms.txt)

MCP は `node mcp/server.mjs` で起動し、同梱データを読み、画面・API と同じ関数を使います。接続方法と呼び出し項目は [MCP の説明](mcp/README.md) を参照してください。

## 取り直し・再計算

Node.js 20以上と npm、原本を取り直すときは curl を使います。npm のキャッシュは作業フォルダ内の `.cache/npm` に作成されます。

```sh
npm ci
npm run fetch
npm run calculate
npm run build
npm test
npx tsc --noEmit
```

- `npm run fetch` は [出典マニフェスト](data/manifests/source-manifest.json) の原本を `.cache/raw/` に取得し照合します。e-Stat の境界 ZIP は、同じ境界でも取得ごとに格納時刻や個々の図形の順番が変わります。原本の SHA-256 とともに、計算に使う小地域コードと図形の組を整列し、座標系定義と合わせた内容の SHA-256 を保存します。原本の内容を更新するときは変更を照合し、`npm run fetch -- --refresh` で版を更新します。位置 CSV・調査表の参照用写しと PDF 転記も対応する版に更新します。
- `npm run calculate` の前に、[高松市公式ページの PDF（令和8年8月版）](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.files/202608itiran.pdf) の区域欄を手元で転記します。UTF-8 の CSV を `_private_inputs/districts_takamatsu.csv` に置き、ヘッダーは `投票区,投票所,町字,番地の範囲,出典URL,版` とします。1行につき投票区×町字を1件、投票区は「第N区」、出典URLは上記PDF、版は資料表題に合わせます。第54区の「―」は行にしません。丁目や甲乙丙を保持し、同じ町字が複数区にある場合は区ごとに行を作ります。改行や区切りを含むセルは CSV の引用符で囲みます。番地範囲は手元に保持し、人口を番地別に割り当てるための入力には使いません。
- `npm run build` は同梱の投票区集計から静的 API を再生成できます。画面を読む場合や API・MCP を使う場合は区域表の準備や原本の取得は不要です。第三者への配布には静的サイトと投票区集計を使用します。
- Playwright の Chromium と日本語フォントを用意し、`npm run screens && npm run submission` で画面を撮り直してからブラウザーの版・横あふれを含む提出用の数値と図を更新します。
- `npm run screens -- --check-only` は画面の計測と操作試験を実行して `submission/screens/check.json` を更新します。実際に使用した Chromium の字体は `platformFonts` に記録します。WebKit と Firefox は起動できた場合に幅を測り、起動できない場合は `unavailable` と記録します。
- `npm run check:pages` は `site/` を `/polling-access-lab/` 配下で配信し、入口・API・モジュールなどの応答、公開 URL の参照先、欠番や深い誤 URL からの復帰を検査します。

伊賀の GTFS 結合試験を提出用の試験件数に含める場合は、`bash packages/transit-core/scripts/fetch-data.sh`、`npm run test:iga`、`npm run submission -- --include-iga` の順に実行します。

## 出典

出典の帰属と原文引用は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) に記録。第63区は位置 CSV の旧会場（国分寺中学校体育館）を市の2026年8月一覧と照合し、国分寺図書館の公式施設座標に置き換えました。ことでんバスは GTFS データリポジトリの香川県一覧で配布を確認できなかったため、事業者の公式 ZIP を採用しました。[高松市の案内](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.html)・[リポジトリの香川県一覧](https://api.gtfs-data.jp/v2/feeds?pref=37)・[ことでんバス公式](https://www.kotoden.co.jp/publichtm/gtfs/index.html)

テスト結果・データ件数・属性数は [提出用の数値](submission/facts.json) に記録。画面の検証記録と説明図は `submission/` に収録しています。
