# データと部品の出典・利用条件

本リポジトリの自作コードは MIT。出典ごとの条件は以下のとおり。取得時刻、ファイルのバイト数と SHA-256 は [出典マニフェスト](data/manifests/source-manifest.json) に記録。

| 出典 | 規約・カタログの短い原文 | 本作品での加工 |
| --- | --- | --- |
| 高松市「投票所一覧」「図書館」 | 「クリエイティブ・コモンズ・ライセンス表示4.0国際 ライセンス」 | 名称・位置の抽出、第63区の現会場の座標補正 |
| 高松市「投票区・投票所一覧表」 | 一般サイトの著作権欄に「著作権法上認められた場合を除き、無断で転用・引用することはできません。」と記載。PDF 固有のオープンライセンス表示は確認できず | 区域欄を手元で人口配分の入力に加工。配布するのは人口・所要時間の統計推計で、区域欄の原文や町字・番地範囲の転記は含まない |
| ことでんバス株式会社 GTFS-JP | 「クリエイティブ・コモンズ 表示 4.0 国際 ライセンス」 | 日曜ダイヤの運行便を検索し、停留所の位置を地図に使用 |
| 総務省統計局 令和2年国勢調査 小地域集計 第3表・統計GIS（政府統計の総合窓口 e-Stat） | 「コンテンツを利用する際は出典を記載してください。」 | 高松市の総数行から65歳以上人口を抽出、境界から重心を算出、投票区単位に配分・集計 |
| 国土交通省 国土数値情報（行政区域データ）2026年版 | 「オープンデータ（CC_BY_4.0）」 | 香川県から高松市の行政界を抽出し、表示用に形状を簡略化 |

- [高松市オープンデータ利用規約](https://opendata.smartcity-takamatsu.jp/odp/tos/)・[投票所一覧](https://opendata.smartcity-takamatsu.jp/ckan/dataset/polling_place_list)・[図書館](https://opendata.smartcity-takamatsu.jp/ckan/dataset/library)
- [高松市一般サイトの利用条件](https://www.city.takamatsu.kagawa.jp/homepage/thissite.html)・[市の投票所案内](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.html)・[PDF（令和8年8月版）](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.files/202608itiran.pdf)
- [ことでんバス データ公開ページ](https://www.kotoden.co.jp/publichtm/gtfs/index.html)・[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)
- [e-Stat 利用規約](https://www.e-stat.go.jp/terms-of-use)・[原表](https://www.e-stat.go.jp/stat-search/files?layout=dataset&stat_infid=000032163635)・[統計GIS](https://www.e-stat.go.jp/help/data-definition-information/download)
- [国土数値情報の利用規約](https://nlftp.mlit.go.jp/ksj/other/agreement.html)・[行政区域2026年版](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html)

## 投票所の名称・座標と区域欄

市のオープンデータ「投票所一覧」には、投票区番号、投票所名、施設の住所、緯度・経度を含む CSV と GeoJSON があります。市のオープンデータ利用規約第1条は CC BY 4.0 を定め、個別のライセンスがある場合はその条件を適用します。配布版を CSV と照合した結果、70区のうち69区で施設名・座標が一致しました。[データセット](https://opendata.smartcity-takamatsu.jp/ckan/dataset/polling_place_list)・[CSV](https://opendata.takamatsu-fact.com/polling_place_list/data.csv)・[利用規約](https://opendata.smartcity-takamatsu.jp/odp/tos/)

第63区の CSV は旧会場「国分寺中学校体育館」です。配布版の名称「国分寺図書館研修展示室」は市公式案内の HTML と PDF の両方で確認できます。配布版の座標は市のオープンデータ「図書館」の国分寺図書館の施設代表点です。[市の投票所案内](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.html)・[PDF（令和8年8月版）](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.files/202608itiran.pdf)・[図書館データ](https://opendata.smartcity-takamatsu.jp/ckan/dataset/library)

PDF の区域欄は各投票区に属する町字・番地範囲を示します。投票所 CSV の住所列は施設の所在地で、区域欄に相当する項目はありません。[市の投票所案内](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.html)・[投票所 CSV](https://opendata.takamatsu-fact.com/polling_place_list/data.csv)

## コードの依存部品

- 作者が別に作った直通便の計算部品 `packages/transit-core`（MIT・同梱）を使用。そのローダーと取得台本は `fflate`（MIT）を利用。
- 再計算は `shapefile`（ISC）を利用。MCP は `@modelcontextprotocol/sdk`（MIT）と `zod`（MIT）を利用。
- 検証と画面取得は TypeScript（Apache-2.0）、Vitest（MIT）、Playwright（Apache-2.0）を利用。依存バージョンは [package-lock.json](package-lock.json)。実行サイトはブラウザーの標準機能と同梱ファイルで動作。写しの日本語描画には実行環境の Noto Sans CJK（OFL-1.1）を使用。
