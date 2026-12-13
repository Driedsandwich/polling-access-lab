# 資料に載せた数の照合

`node deck/check-numbers.mjs` で `submission/facts.json` と本文、転記した画面の数、応募欄の字数を照合する。表は `node deck/check-numbers.mjs --print-table` で再出力できる。頁は HTML の section 順。出現ごとに記載する。丸い番号は画面を読む順の目印。リンク先のパス内の数字は参照識別子。

収録 PNG は表示する切り出しを目視で読み取り、台本に転記した。照合は転記と facts.json の間で行う。表の `percentile` 相当の表記「90パーセンタイル」と画面の「9割」は `p90Minutes` の欄名、幅390pxは `overflow390Px` の欄名に対応する。MCP のツール数は配列の要素数。日付・時刻・版は文字列として照合する。

<!-- numbers:start -->
| 頁 | 資料での書き方 | 掲載箇所 | facts.json の欄の道 | 欄の値 |
| --- | --- | --- | --- | --- |
| 1 | 70投票区 | 本文 | `counts.districts` | `70` |
| 1 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 1 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 1 | 第6区 | 本文 | `comparison.destinationId` | `6` |
| 1 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 1 | 第6区 | 本文 | `comparison.destinationId` | `6` |
| 1 | 2,204 | 本文 | `comparison.newOver` | `2204` |
| 1 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 1 | 2,967人 | 本文 | `comparison.district.transition.comparable` | `2967` |
| 1 | 350案 | 本文 | `counts.closureOptions` | `350` |
| 1 | 1か所 | 本文 | `description` | `"各比較は投票所を仮に1か所閉じた場合の試算です。どの投票所についても、高松市が閉鎖を計画・検討していることや、実際の閉鎖案を示すものではありません。"` |
| 1 | 20分 | 画面・screenshot-hero | `comparison.thresholdMinutes` | `20` |
| 1 | 2,204人 | 画面・screenshot-hero | `comparison.newOver` | `2204` |
| 1 | 第5区 | 画面・screenshot-hero | `comparison.closedId` | `5` |
| 1 | 第6区 | 画面・screenshot-hero | `comparison.destinationId` | `6` |
| 1 | 0人 | 画面・screenshot-hero | `comparison.district.transition.relieved` | `0` |
| 1 | 2020年 | 画面・screenshot-hero | `assumptions.populationYear` | `2020` |
| 1 | 65歳以上 | 画面・screenshot-hero | `assumptions.minimumAge` | `65` |
| 1 | 3 km/h | 画面・screenshot-hero | `assumptions.walkingSpeedKmh` | `3` |
| 1 | 20分 | 画面・screenshot-hero | `comparison.thresholdMinutes` | `20` |
| 1 | 07:00 | 画面・screenshot-hero | `assumptions.departureFrom` | `"07:00"` |
| 1 | 19:00 | 画面・screenshot-hero | `assumptions.returnBy` | `"19:00"` |
| 1 | 第5区 | 画面・screenshot-settings | `comparison.closedId` | `5` |
| 1 | 20分 | 画面・screenshot-maps | `comparison.thresholdMinutes` | `20` |
| 1 | 53,075人 | 画面・screenshot-maps | `comparison.city.current.over` | `53075` |
| 1 | 55,279人 | 画面・screenshot-maps | `comparison.city.changed.over` | `55279` |
| 1 | 5区 | 画面・screenshot-maps | `comparison.closedId` | `5` |
| 1 | 5区 | 画面・screenshot-maps | `comparison.closedId` | `5` |
| 2 | 5候補 | 本文 | `assumptions.candidateCount` | `5` |
| 2 | 53,075人 | 本文 | `baseline.bus_walk.over` | `53075` |
| 2 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 2 | 114,526人 | 本文 | `baseline.bus_walk.estimated` | `114526` |
| 2 | 15 | 本文 | `assumptions.thresholdsMinutes.0` | `15` |
| 2 | 20 | 本文 | `assumptions.thresholdsMinutes.1` | `20` |
| 2 | 30分 | 本文 | `assumptions.thresholdsMinutes.2` | `30` |
| 2 | 658か所 | 本文 | `counts.gtfsStops` | `658` |
| 2 | 1,034便 | 本文 | `counts.gtfsTrips` | `1034` |
| 2 | 58件 | 本文 | `verification.testsPassed` | `58` |
| 2 | 3ツール | 本文 | `verification.mcpTools` | `["list_polling_places","district_access","simulate_closure"]` |
| 2 | 53,075人 | 画面・screenshot-counts | `comparison.city.current.over` | `53075` |
| 2 | 55,279人 | 画面・screenshot-counts | `comparison.city.changed.over` | `55279` |
| 2 | 493人 | 画面・screenshot-uncomputed | `comparison.city.current.uncalculated` | `493` |
| 2 | 第5区 | 画面・screenshot-uncomputed | `comparison.closedId` | `5` |
| 2 | 493人 | 画面・screenshot-uncomputed | `comparison.city.changed.uncalculated` | `493` |
| 2 | 第6区 | 画面・screenshot-uncomputed | `comparison.destinationId` | `6` |
| 2 | 第5投票区 | 画面・screenshot-details | `comparison.closedId` | `5` |
| 2 | 65歳以上 | 画面・screenshot-details | `assumptions.minimumAge` | `65` |
| 2 | 2,967人 | 画面・screenshot-details | `comparison.district.estimatedPopulation` | `2967` |
| 2 | 20 分 | 画面・screenshot-details | `comparison.thresholdMinutes` | `20` |
| 2 | 589人 | 画面・screenshot-details | `comparison.district.current.over` | `589` |
| 2 | 2,793人 | 画面・screenshot-details | `comparison.district.changed.over` | `2793` |
| 2 | 16.03分 | 画面・screenshot-details | `comparison.district.current.distribution.medianMinutes` | `16.03` |
| 2 | 39.98分 | 画面・screenshot-details | `comparison.district.changed.distribution.medianMinutes` | `39.98` |
| 2 | 9割 | 画面・screenshot-details | `comparison.district.current.distribution.p90Minutes` | `67.23` |
| 2 | 67.23分 | 画面・screenshot-details | `comparison.district.current.distribution.p90Minutes` | `67.23` |
| 2 | 93.47分 | 画面・screenshot-details | `comparison.district.changed.distribution.p90Minutes` | `93.47` |
| 2 | 0人 | 画面・screenshot-details | `comparison.district.current.uncalculated` | `0` |
| 2 | 0人 | 画面・screenshot-details | `comparison.district.changed.uncalculated` | `0` |
| 2 | 65歳以上 | 画面・screenshot-details | `assumptions.minimumAge` | `65` |
| 2 | 115,019人 | 画面・screenshot-details | `counts.estimatedPopulation` | `115019` |
| 2 | 251人 | 画面・screenshot-details | `counts.populationOutsideEstimate` | `251` |
| 2 | 0人 | 画面・screenshot-details | `comparison.district.transition.newlyUncalculated` | `0` |
| 2 | 2,967人 | 画面・screenshot-details | `comparison.district.transition.comparable` | `2967` |
| 3 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 3 | 第6区 | 本文 | `comparison.destinationId` | `6` |
| 3 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 3 | 589人 | 本文 | `comparison.district.current.over` | `589` |
| 3 | 2,793人 | 本文 | `comparison.district.changed.over` | `2793` |
| 3 | 16.03分 | 本文 | `comparison.district.current.distribution.medianMinutes` | `16.03` |
| 3 | 39.98分 | 本文 | `comparison.district.changed.distribution.medianMinutes` | `39.98` |
| 3 | 90パーセンタイル | 本文 | `comparison.district.current.distribution.p90Minutes` | `67.23` |
| 3 | 67.23分 | 本文 | `comparison.district.current.distribution.p90Minutes` | `67.23` |
| 3 | 93.47分 | 本文 | `comparison.district.changed.distribution.p90Minutes` | `93.47` |
| 3 | 53,075人 | 本文 | `comparison.city.current.over` | `53075` |
| 3 | 55,279人 | 本文 | `comparison.city.changed.over` | `55279` |
| 3 | 114,526人 | 本文 | `comparison.city.current.estimated` | `114526` |
| 3 | 114,526人 | 本文 | `comparison.city.changed.estimated` | `114526` |
| 3 | 2,967人 | 本文 | `comparison.district.transition.comparable` | `2967` |
| 3 | 2,204人 | 本文 | `comparison.newOver` | `2204` |
| 3 | 3ツール | 本文 | `verification.mcpTools` | `["list_polling_places","district_access","simulate_closure"]` |
| 3 | 58件 | 本文 | `verification.testsPassed` | `58` |
| 4 | 2020年 | 本文 | `assumptions.populationYear` | `2020` |
| 4 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 4 | 115,270人 | 本文 | `counts.municipalPopulation` | `115270` |
| 4 | 115,019人 | 本文 | `counts.estimatedPopulation` | `115019` |
| 4 | 114,526人 | 本文 | `baseline.bus_walk.estimated` | `114526` |
| 4 | 53 | 本文 | `counts.splitAreas` | `53` |
| 4 | 277行 | 本文 | `counts.censusSmallAreaRows` | `277` |
| 4 | 228 | 本文 | `counts.matchedCensusAreas` | `228` |
| 4 | 219 | 本文 | `counts.numericAreas` | `219` |
| 4 | 219 | 本文 | `counts.areasWithCentroid` | `219` |
| 5 | 2026-12-13 | 本文 | `assumptions.serviceDate` | `"2026-12-13"` |
| 5 | 07:00 | 本文 | `assumptions.departureFrom` | `"07:00"` |
| 5 | 10分 | 本文 | `assumptions.visitMinutes` | `10` |
| 5 | 19:00 | 本文 | `assumptions.returnBy` | `"19:00"` |
| 5 | 1.3倍 | 本文 | `assumptions.walkingDetourFactor` | `1.3` |
| 5 | 3km | 本文 | `assumptions.walkingSpeedKmh` | `3` |
| 5 | 12分 | 本文 | `assumptions.maxWalkToStopMinutes` | `12` |
| 5 | ことでんバス_20261001-20270331 | 本文 | `feed.version` | `"ことでんバス_20261001-20270331"` |
| 5 | 2026-10-01 | 本文 | `feed.start` | `"2026-10-01"` |
| 5 | 2027-03-31 | 本文 | `feed.end` | `"2027-03-31"` |
| 5 | 658か所 | 本文 | `counts.gtfsStops` | `658` |
| 5 | 1,034便 | 本文 | `counts.gtfsTrips` | `1034` |
| 5 | 435便 | 本文 | `counts.sundayTrips` | `435` |
| 5 | 20分 | 本文 | `assumptions.defaultThresholdMinutes` | `20` |
| 5 | 60,690人 | 本文 | `baseline.walk.over` | `60690` |
| 5 | 53,075人 | 本文 | `baseline.bus_walk.over` | `53075` |
| 6 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 6 | 第6区 | 本文 | `comparison.destinationId` | `6` |
| 6 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 6 | 2,204人 | 本文 | `comparison.newOver` | `2204` |
| 6 | 6 | 本文 | `comparison.destinationId` | `6` |
| 6 | 20 | 本文 | `comparison.thresholdMinutes` | `20` |
| 6 | 5 | 本文 | `comparison.closedId` | `5` |
| 6 | 6 | 本文 | `comparison.destinationId` | `6` |
| 6 | 20 | 本文 | `comparison.thresholdMinutes` | `20` |
| 6 | 2026-12-13 | 本文 | `dataVersion.retrievedOn` | `"2026-12-13"` |
| 6 | fb6939a34f37 | 本文 | `dataVersion.sha256Prefix` | `"fb6939a34f37"` |
| 7 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 7 | 第6区 | 本文 | `comparison.destinationId` | `6` |
| 7 | 2,204人 | 本文 | `comparison.newOver` | `2204` |
| 7 | 2,967人 | 本文 | `comparison.district.transition.comparable` | `2967` |
| 7 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 7 | 15 | 本文 | `assumptions.thresholdsMinutes.0` | `15` |
| 7 | 20 | 本文 | `assumptions.thresholdsMinutes.1` | `20` |
| 7 | 30分 | 本文 | `assumptions.thresholdsMinutes.2` | `30` |
| 8 | 70投票区 | 本文 | `counts.districts` | `70` |
| 8 | 70投票所 | 本文 | `counts.pollingPlaces` | `70` |
| 8 | 350案 | 本文 | `counts.closureOptions` | `350` |
| 8 | 74ファイル | 本文 | `verification.apiFiles` | `74` |
| 8 | 3ツール | 本文 | `verification.mcpTools` | `["list_polling_places","district_access","simulate_closure"]` |
| 8 | 58 | 本文 | `verification.testsPassed` | `58` |
| 8 | 58件 | 本文 | `verification.testsTotal` | `58` |
| 8 | 0件 | 本文 | `verification.tscErrors` | `0` |
| 8 | 390px | 本文 | `verification.overflow390Px` | `0` |
| 8 | 23件 | 本文 | `verification.browserChecks` | `23` |
| 8 | 0 | 本文 | `verification.overflow390Px` | `0` |
| 8 | 44px | 本文 | `verification.minControlWidthPx` | `44` |
| 8 | 44px | 本文 | `verification.minControlHeightPx` | `44` |
| 8 | 70投票区 | 画面・screenshot-mobile | `counts.districts` | `70` |
| 8 | 1か所 | 画面・screenshot-mobile | `description` | `"各比較は投票所を仮に1か所閉じた場合の試算です。どの投票所についても、高松市が閉鎖を計画・検討していることや、実際の閉鎖案を示すものではありません。"` |
| 8 | 1か所 | 画面・screenshot-mobile | `description` | `"各比較は投票所を仮に1か所閉じた場合の試算です。どの投票所についても、高松市が閉鎖を計画・検討していることや、実際の閉鎖案を示すものではありません。"` |
| 8 | 20分 | 画面・screenshot-mobile | `comparison.thresholdMinutes` | `20` |
| 8 | 2,204人 | 画面・screenshot-mobile | `comparison.newOver` | `2204` |
| 8 | 第5区 | 画面・screenshot-mobile | `comparison.closedId` | `5` |
| 8 | 第6区 | 画面・screenshot-mobile | `comparison.destinationId` | `6` |
| 8 | 0人 | 画面・screenshot-mobile | `comparison.district.transition.relieved` | `0` |
| 8 | 2020年 | 画面・screenshot-mobile | `assumptions.populationYear` | `2020` |
| 8 | 65歳以上 | 画面・screenshot-mobile | `assumptions.minimumAge` | `65` |
| 8 | 3 km/h | 画面・screenshot-mobile | `assumptions.walkingSpeedKmh` | `3` |
| 8 | 20分 | 画面・screenshot-mobile | `comparison.thresholdMinutes` | `20` |
| 8 | 07:00 | 画面・screenshot-mobile | `assumptions.departureFrom` | `"07:00"` |
| 8 | 19:00 | 画面・screenshot-mobile | `assumptions.returnBy` | `"19:00"` |
| 9 | 3ツール | 本文 | `verification.mcpTools` | `["list_polling_places","district_access","simulate_closure"]` |
| 10 | 251人 | 本文 | `counts.populationOutsideEstimate` | `251` |
| 10 | 493人 | 本文 | `baseline.bus_walk.uncalculated` | `493` |
<!-- numbers:end -->

## 審査員役での読み直し

| 物差し | 修正前 | 修正後 | 評価を下げた箇所と資料での手当て |
| --- | --- | --- | --- |
| 実用度 | 4/5 | 4/5 | 代表点や均等配分の影響を判断しづらかった。代替先を固定して条件を切り替え、差が大きい条件から停留所への道や帰りの便を確認する手順を追加。近似の影響量は最終頁の「補足」で今後確かめる点として示した。 |
| 完成度 | 4/5 | 5/5 | JSON のどの値と MCP のどの引数を照合するかが一読で分かりにくかった。JSON のキーと MCP の引数を明示し、同梱版の実画面・静的 API・MCP の出力を再照合。点は同梱版を対象とする。 |
| 挑戦度 | 3/5 | 4/5 | AI の取得口が機能紹介にとどまっていた。議会資料への引用時に人が母数、条件、版と根拠IDを確認する流れと、GTFS 更新時の照合手順を追記。議会資料での利用は提案として示した。 |

## 改訂原稿からの修正

1. 試験の区分は `verification.testSuites.standard` の58件中58件に修正。standard 56件と igaIntegration 2件の内訳は現行 facts.json にないため取り下げた。K2 の「試験56件」も58件に変更した。
2. ブラウザ確認を18件から `verification.browserChecks` の23件に修正。計測幅390px、横はみ出し0、操作部44pxを掲載した。
3. 完成度の確認範囲は `verification.browser` の Chromium。幅390pxの初期表示・選択中・適用後は [画面検証記録](../submission/screens/check.json) の `layouts` を参照。WebKit と Firefox は最終頁の「補足」に今後の確認先として記載した。
4. サイト容量の旧値1,333,222 bytes と合計1,945,594 bytesは、現行の `verification.siteBytes` が1,340,570、`verification.siteAndProcessedBytes` が1,952,942。誌面では動作範囲に関係する API ファイル数を掲載した。
5. 2,100条件中121条件で両指標が異なるという主張は facts.json にないため取り下げた。比較区の新規超過と市全体の増減は定義と両案の値を示した。
6. 片道時間の中央値・分位は README「試算の方法と限界」に従い、算定済み人口で重み付けすることを明示した。
7. 公開先と API は README、MCP の起動・引数は `mcp/README.md`、閉鎖案の照合位置は `site/llms.txt` と同梱 JSON の記録に従って掲載した。MCP はローカル stdio 接続。
8. 原データ・利用条件は README と THIRD_PARTY_NOTICES に対応する資料・規約へのリンクを掲載。市の PDF の区域欄から配布する範囲は人口・所要時間の推計と記載した。取得・再計算は README の手順と手元入力の条件を掲載した。ライセンスの版番号と原本の完全なハッシュは参照先に置いた。
9. 実画面がないという前提を改め、提供された変更案適用済みの PNG を使用した。GTFS は README で確認できる事業者公式配布と収録版を掲載した。賞の応募区分やリポジトリ掲載状況は誌面で断定していない。
