# データと部品の出典・利用条件

本リポジトリの自作コードは MIT。出典ごとの条件は以下のとおり。取得時刻、ファイルのバイト数と SHA-256 は [出典マニフェスト](data/manifests/source-manifest.json) に記録。

| 出典 | 規約・カタログの短い原文 | 本作品での加工 |
| --- | --- | --- |
| 高松市「投票所一覧」「図書館」 | 「クリエイティブ・コモンズ・ライセンス表示4.0国際 ライセンス」 | 名称・位置の抽出、第63区の現会場の座標補正 |
| 高松市「投票区・投票所一覧表」 | 一般サイトの著作権欄に「無断で転用・引用することはできません。」、区域表固有のオープンライセンスは未確認 | 手元で転記した区域を集計に使用。配布する投票区別の結果は統計推計 |
| ことでんバス株式会社 GTFS-JP | 「クリエイティブ・コモンズ 表示 4.0 国際 ライセンス」 | 日曜ダイヤの運行便を検索し、停留所の位置を地図に使用 |
| 総務省統計局 令和2年国勢調査 小地域集計 第3表・統計GIS（政府統計の総合窓口 e-Stat） | 「コンテンツを利用する際は出典を記載してください。」 | 高松市の総数行から65歳以上人口を抽出、境界から重心を算出、投票区単位に配分・集計 |
| 国土交通省 国土数値情報（行政区域データ）2026年版 | 「オープンデータ（CC_BY_4.0）」 | 香川県から高松市の行政界を抽出し、表示用に形状を簡略化 |

- [高松市オープンデータ利用規約](https://opendata.smartcity-takamatsu.jp/odp/tos/)・[投票所一覧](https://opendata.smartcity-takamatsu.jp/ckan/dataset/polling_place_list)・[図書館](https://opendata.smartcity-takamatsu.jp/ckan/dataset/library)
- [高松市一般サイトの利用条件](https://www.city.takamatsu.kagawa.jp/homepage/thissite.html)・[市の投票所案内](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.html)
- [ことでんバス データ公開ページ](https://www.kotoden.co.jp/publichtm/gtfs/index.html)・[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)
- [e-Stat 利用規約](https://www.e-stat.go.jp/terms-of-use)・[原表](https://www.e-stat.go.jp/stat-search/files?layout=dataset&stat_infid=000032163635)・[統計GIS](https://www.e-stat.go.jp/help/data-definition-information/download)
- [国土数値情報の利用規約](https://nlftp.mlit.go.jp/ksj/other/agreement.html)・[行政区域2026年版](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html)

## コードの依存部品

- 共通の直通便検索として提供済みの `packages/transit-core`（MIT）を使用。そのローダーと取得台本は `fflate`（MIT）を利用。
- 再計算は `shapefile`（ISC）を利用。MCP は `@modelcontextprotocol/sdk`（MIT）と `zod`（MIT）を利用。
- 検証と画面取得は TypeScript（Apache-2.0）、Vitest（MIT）、Playwright（Apache-2.0）を利用。依存バージョンは [package-lock.json](package-lock.json)。実行サイトはブラウザーの標準機能と同梱ファイルで動作。写しの日本語描画には実行環境の Noto Sans CJK（OFL-1.1）を使用。
