# 説明資料の出典

公開資料の閲覧日は 2026年12月22日。作品の収録データの版は[出典マニフェスト](../data/manifests/source-manifest.json)を参照。引用は本文の該当箇所を抜き出し、PDF の改行と文字間の空白を整えた。

## 困りごとの根拠

高松市議会の総務常任委員会「投票環境の向上について」（所管事務調査報告、2026年3月）。本文3頁の提言「各投票所の利用状況を踏まえて、本市全体の投票所の最適化を検討すること。」を、配置を検討する場面の根拠にした。[市の報告一覧](https://www.city.takamatsu.kagawa.jp/smph/kurashi/shigikai/kaigi/katsudo/shokanjimu_R7.html) ／ [報告書](https://www.city.takamatsu.kagawa.jp/kurashi/shigikai/kaigi/katsudo/shokanjimu_R7.files/soumu.pdf#page=4)

| 参照 | 照合値 | 調査名・年・原文の位置 | 原文抜き書き | URL |
| --- | --- | --- | --- | --- |
| <a id="city-report-year"></a>発行年 | 2026 | 高松市議会「投票環境の向上について」所管事務調査報告、2026年、表紙 | 「令和８年３月」 | [PDF 表紙](https://www.city.takamatsu.kagawa.jp/kurashi/shigikai/kaigi/katsudo/shokanjimu_R7.files/soumu.pdf#page=1) |

市議会広報と同年度の対話会資料も読み、委員会の提言は上記の所管事務調査の原本を採用した。[たかまつ市議会レポート春号](https://www.city.takamatsu.kagawa.jp/kurashi/shigikai/koho/report/g_soumu_up20260421.files/shigikai_225_security.pdf) ／ [まちづくり対話会の結果](https://www.city.takamatsu.kagawa.jp/kurashi/shigikai/kaigi/hokokukai/oidemai_talk.files/somu_kekka.pdf)

## 比較に使った先行例

| 名・時期 | 読んだ箇所と原文抜き書き | URL |
| --- | --- | --- |
| GoVote KAWASAKI ～さそいあって選挙にいこう！～／UDC2023 | 公式結果の一般部門・銀賞に掲載。制作者 README の概要「川崎市内のポスター掲示場設置場所、投票所、期日前投票所、センキョ割実施店舗を 確認できるアプリです」 | [主催の受賞結果](https://urbandata-challenge.jp/news/udc2023prize) ／ [制作者の README](https://github.com/openkawasaki/govote-kawasaki) |
| Esri「位置情報に基づく包括的な選挙計画」／公開日表示なし | 「投票所選定の改善と解析」の「人口統計、アクセシビリティー、インフラストラクチャー、政策基準」および「迅速に評価し、スコアとランクを付けることができます。」 | [Esri の選挙計画](https://www.esri.com/ja-jp/industries/elections/workflows/planning) |
| Tadahiko Murata・Kenta Konishi「Making a Practical Policy Proposal for Polling Place Assignment Using Voting Simulation Tool」／2013年3月 | 学会抄録の高槻市の事例。現状と提案配置の差を示し、遠くなる住民の支援策を検討。「they simulate a case with free shuttle bus service using our model.」 | [計測自動制御学会の抄録](https://www.sice.or.jp/kaishi/ronbun/ron2000/jcmsi201302.htm#paper9) |

GoVote の記述は、受賞した活動と制作者が説明したアプリの内容を対象とする。比較表は公開資料が説明する用途・機能と、この作品の具体的な使い方を対応させた。

## 試算の人口と徒歩の前提

人数は国勢調査の65歳以上人口を投票区に配分した推計。徒歩のみ・徒歩＋直通バスは、その人口に適用する移動条件。第5区の推計人口は `comparison.district.estimatedPopulation` にあり、第6区への振替例で前後の時間を算定した `comparison.district.transition.comparable` と一致する。同条件での候補別の新規超過人数は配布データの `candidates[].transitions.bus_walk.20.newOver` を参照。[提出用の数値](../submission/facts.json) ／ [振替候補の配布データ](../site/api/v1/closure/5.json)

徒歩の距離・速度・停留所までの上限は作者が置いた前提。歩行速度の参考として、山口市「山口市コンパクト・プラス・ネットワークのまちづくり計画」本文80頁の「歩行速度の設定」は「平地：50m／分」としている。これは時速3kmに相当する。参照箇所は平地の速度の設定例。[作品の試算方法](../README.md#試算の方法と限界) ／ [山口市の原文](https://www.city.yamaguchi.lg.jp/uploaded/attachment/112362.pdf#page=86)

集計外の251人は、65歳以上の公表人口と投票区に配分できた人口の差。README は「配分できなかった251人を集計外としています」と記載。数値は `counts.populationOutsideEstimate` で照合できる。[README の使い方](../README.md#使う人向け) ／ [提出用の数値](../submission/facts.json)

| 参照 | 照合値 | 原文抜き書き | 出典 |
| --- | --- | --- | --- |
| <a id="district-without-place"></a>対象外の投票区 | 54 | 『市の一覧で投票所欄が「―」の第54区を除く70区が対象です。』 | [README の使い方](../README.md#使う人向け) |
| <a id="cc-by-version"></a>ことでんバス GTFS と行政区域の許諾の版 | 4.0 | 収録データの許諾の欄はどちらも「CC BY 4.0」（行政区域の原文は「CC_BY_4.0」）。 | [収録データの一覧](../data/manifests/source-manifest.json) |
| <a id="map-scale-km"></a>比較画面の地図の縮尺（km） | 5 | 収録画面の左右の地図にある「5 km」の縮尺表示。 | [地図の描画コード](../site/assets/map.mjs) |
| <a id="supplement-page"></a>補足の掲載頁 | 11 | 資料の末尾にある補足。 | [資料の補足](index.html#title-supplement) |

## 更新と他の町への展開

| データ | 確認できた公開の範囲・原文抜き書き | URL |
| --- | --- | --- |
| 国勢調査の小地域人口 | 総務省統計局は「小地域集計は、全市区町村について、市区町村よりも小さい単位である町丁・字等の別に人口や世帯数等を集計する」と説明。e-Stat に「男女，年齢（5歳階級）別人口，平均年齢及び総年齢－町丁・字等」の都道府県別の表がある。調査時点は2020年10月。 | [総務省統計局の利用案内](https://www.stat.go.jp/data/kokusei/2020/kekka/pdf/u_guide_2020.pdf#page=9) ／ [e-Stat 小地域集計の一覧](https://www.e-stat.go.jp/stat-search/files?cycle=0&layout=datalist&page=1&tclass1=000001136472&tclass3val=0&toukei=00200521&tstat=000001136464) |
| 国勢調査の小地域境界 | 「令和２年国勢調査 町丁・字等境界データ」の提供単位は「都道府県、市区町村」。 | [e-Stat 境界データの提供単位](https://www.e-stat.go.jp/index.php/help/data-definition-information/download) |
| 行政界 | 国土数値情報「行政区域データ」の世界測地系2026年版に「全国」の行がある。 | [国土交通省の行政区域データ](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html) |
| 投票所の位置と投票区の割当 | デジタル庁の定義書に「投票所一覧　（C、Dに格納）」があり、更新時の標準適用を推奨。全国一律の配布を示すページではない。高松市の公式一覧は「各投票所区域内の住所を掲載しています」。会場位置と投票区の割当は各市町村から入手する。 | [デジタル庁 自治体標準オープンデータセット](https://www.digital.go.jp/resources/open_data/municipal-standard-data-set-test) ／ [高松市 投票所一覧表](https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.html) |
| GTFS の停留所と時刻表 | 国交省の実証記事は、地方の小規模バス等で「GTFS（General Transit Feed Specification：公共交通データの国際標準フォーマット）が未整備、あるいは一度整備しても更新が継続できず」と報告。地域と事業者ごとに入手と更新日を確かめる。 | [国土交通省 COMmmmONS](https://www.mlit.go.jp/commmmons/projectreport/11_02/) |

原本に合わせて投票区の割当を記した計算用ファイルと参照表を用意し、採用年次と代表日を `scripts/conditions.mjs` の計算条件と照合する。別の町での実行には自治体コード・投票区・施設補正など、高松市に固有の設定の変更も必要。役割の分担と他の町への展開はこれからの計画。[README「原本から再計算」](../README.md#原本から再計算) ／ [README「同梱データで再生成・試験」](../README.md#同梱データで再生成試験)

## GTFS 賞と作品の原データ

ことでんバスの時刻表データ（GTFS-JP）を直通バスの往復判定に使っており、主催の2026年作品募集要領が GTFS 賞の条件に挙げる「その他のGTFSデータを使用している作品。」に該当する。公式配布ページは「GTFS形式の乗換案内情報データ」を「オープンデータとして公開いたします。」と説明している。[主催の作品募集要領](https://urbandata-challenge.jp/udc2026_entry) ／ [事業者の配布ページ](https://www.kotoden.co.jp/publichtm/gtfs/index.html)

- 高松市の[オープンデータ「投票所一覧」](https://opendata.smartcity-takamatsu.jp/ckan/dataset/polling_place_list)を位置と会場名の基にした。図書館データで収録版の会場を補正した経緯、区域欄の取り扱いは[利用条件の原文と加工記録](../THIRD_PARTY_NOTICES.md)を参照。
- 集計、試験、画面の数値は[提出用の数値](../submission/facts.json)と[画面検証記録](../submission/screens/check.json)で確認できる。収録データの原本 URL・取得時点・利用条件は[出典マニフェスト](../data/manifests/source-manifest.json)を参照。

## 先行例の閲覧結果

| URL | 閲覧結果と採否 |
| --- | --- |
| [川南町「投票区割りの適正化」PDF](https://www.chisou.go.jp/tiiki/toshisaisei/itoshisaisei/municipalities/download/activities/2024/kawaminami.pdf) | [内閣府の事例一覧](https://www.chisou.go.jp/tiiki/toshisaisei/itoshisaisei/municipalities/jirei_index_45.html)と初回表示のPDF冒頭で題を確認。該当の6〜7頁は再取得できず、直接取得は HTTP 404。比較表には採用しなかった。 |
| [村田・小西論文 DOI](https://doi.org/10.9746/jcmsi.6.124) | DOI の転送先は HTTP 403。比較表の根拠には閲覧できた学会公式抄録を採用し、DOI の転送先は使用しなかった。 |
