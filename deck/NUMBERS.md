# 資料に載せた数の照合

`node deck/check-numbers.mjs` で、本文と画面の数を [提出用の数値](../submission/facts.json) ／ [公開資料の抜き書き](SOURCES.md) ／ [振替候補の配布データ](../site/api/v1/closure/5.json) と照合し、応募欄の空白込みの字数も確認する。表は `node deck/check-numbers.mjs --write` で更新できる。

頁は掲載順。数が複数回出る場合は出現ごとに記載する。出典資料を参照する数のリンクは、根拠を記載した SOURCES.md の該当行を指す。収録画面の数は切り出しから読み取り、提出用の数値や地図の縮尺表示と照合する。丸い番号は画面と説明の対応を示す。

<!-- numbers:start -->
| 頁 | 資料での書き方 | 掲載箇所 | 出典の欄または行 | 欄の値 |
| --- | --- | --- | --- | --- |
| 1 | 70投票区 | 本文 | `counts.districts` | `70` |
| 1 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 1 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 1 | 第6区 | 本文 | `comparison.destinationId` | `6` |
| 1 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 1 | 第6区 | 本文 | `comparison.destinationId` | `6` |
| 1 | 2,204 | 本文 | `comparison.newOver` | `2204` |
| 1 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 1 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 1 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 1 | 2,967人 | 本文 | `comparison.district.estimatedPopulation` | `2967` |
| 1 | 20分 | 画面・screenshot-maps | `comparison.thresholdMinutes` | `20` |
| 1 | 53,075人 | 画面・screenshot-maps | `comparison.city.current.over` | `53075` |
| 1 | 55,279人 | 画面・screenshot-maps | `comparison.city.changed.over` | `55279` |
| 1 | 5区 | 画面・screenshot-maps | `comparison.closedId` | `5` |
| 1 | 5区 | 画面・screenshot-maps | `comparison.closedId` | `5` |
| 1 | 5 km | 画面・screenshot-maps | [SOURCES.md の数値行](SOURCES.md#map-scale-km) | `"5"` |
| 1 | 6区 | 画面・screenshot-maps | `comparison.destinationId` | `6` |
| 1 | 5 km | 画面・screenshot-maps | [SOURCES.md の数値行](SOURCES.md#map-scale-km) | `"5"` |
| 2 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 2 | 2026年 | 本文 | [SOURCES.md の数値行](SOURCES.md#city-report-year) | `"2026"` |
| 3 | 5候補 | 本文 | `assumptions.candidateCount` | `5` |
| 3 | 15 | 本文 | `assumptions.thresholdsMinutes.0` | `15` |
| 3 | 20 | 本文 | `assumptions.thresholdsMinutes.1` | `20` |
| 3 | 30分 | 本文 | `assumptions.thresholdsMinutes.2` | `30` |
| 3 | 第5区 | 画面・screenshot-settings | `comparison.closedId` | `5` |
| 3 | 第6区 | 画面・screenshot-settings | `comparison.destinationId` | `6` |
| 3 | 1.39 | 画面・screenshot-settings | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=6].distanceKm` | `1.386` |
| 3 | 20分 | 画面・screenshot-conditions | `comparison.thresholdMinutes` | `20` |
| 3 | 20分 | 画面・screenshot-maps | `comparison.thresholdMinutes` | `20` |
| 3 | 53,075人 | 画面・screenshot-maps | `comparison.city.current.over` | `53075` |
| 3 | 55,279人 | 画面・screenshot-maps | `comparison.city.changed.over` | `55279` |
| 3 | 5区 | 画面・screenshot-maps | `comparison.closedId` | `5` |
| 3 | 5区 | 画面・screenshot-maps | `comparison.closedId` | `5` |
| 3 | 5 km | 画面・screenshot-maps | [SOURCES.md の数値行](SOURCES.md#map-scale-km) | `"5"` |
| 3 | 6区 | 画面・screenshot-maps | `comparison.destinationId` | `6` |
| 3 | 5 km | 画面・screenshot-maps | [SOURCES.md の数値行](SOURCES.md#map-scale-km) | `"5"` |
| 4 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 4 | 第6区 | 本文 | `comparison.destinationId` | `6` |
| 4 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 4 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 4 | 589人 | 本文 | `comparison.district.current.over` | `589` |
| 4 | 2,793人 | 本文 | `comparison.district.changed.over` | `2793` |
| 4 | 16.03分 | 本文 | `comparison.district.current.distribution.medianMinutes` | `16.03` |
| 4 | 39.98分 | 本文 | `comparison.district.changed.distribution.medianMinutes` | `39.98` |
| 4 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 4 | 53,075人 | 本文 | `comparison.city.current.over` | `53075` |
| 4 | 55,279人 | 本文 | `comparison.city.changed.over` | `55279` |
| 4 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 4 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 4 | 2,204 | 本文 | `comparison.newOver` | `2204` |
| 4 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 4 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 4 | 2,967人 | 本文 | `comparison.district.estimatedPopulation` | `2967` |
| 4 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 5 | 2026-12-13 | 本文 | `assumptions.serviceDate` | `"2026-12-13"` |
| 5 | 11頁 | 本文 | [SOURCES.md の数値行](SOURCES.md#supplement-page) | `"11"` |
| 5 | 07:00 | 本文 | `assumptions.departureFrom` | `"07:00"` |
| 5 | 10分 | 本文 | `assumptions.visitMinutes` | `10` |
| 5 | 19:00 | 本文 | `assumptions.returnBy` | `"19:00"` |
| 5 | 2020年 | 本文 | `assumptions.populationYear` | `2020` |
| 5 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 5 | 11頁 | 本文 | [SOURCES.md の数値行](SOURCES.md#supplement-page) | `"11"` |
| 5 | 1.3倍 | 本文 | `assumptions.walkingDetourFactor` | `1.3` |
| 5 | 3km | 本文 | `assumptions.walkingSpeedKmh` | `3` |
| 5 | 12分 | 本文 | `assumptions.maxWalkToStopMinutes` | `12` |
| 6 | 5候補 | 本文 | `assumptions.candidateCount` | `5` |
| 6 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 7 | 第5区 | 本文 | `comparison.closedId` | `5` |
| 7 | 20分 | 本文 | `comparison.thresholdMinutes` | `20` |
| 7 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 7 | 第4区 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=4].destinationId` | `4` |
| 7 | 762人 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=4].transitions.bus_walk.20.newOver` | `762` |
| 7 | 第3区 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=3].destinationId` | `3` |
| 7 | 762人 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=3].transitions.bus_walk.20.newOver` | `762` |
| 7 | 第2区 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=2].destinationId` | `2` |
| 7 | 1,809人 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=2].transitions.bus_walk.20.newOver` | `1809` |
| 7 | 第1区 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=1].destinationId` | `1` |
| 7 | 2,121人 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=1].transitions.bus_walk.20.newOver` | `2121` |
| 7 | 第6区 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=6].destinationId` | `6` |
| 7 | 2,204人 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=6].transitions.bus_walk.20.newOver` | `2204` |
| 7 | 第4区 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=4].destinationId` | `4` |
| 7 | 第3区 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=3].destinationId` | `3` |
| 7 | 589人 | 本文 | `comparison.district.current.over` | `589` |
| 7 | 762人 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=4].transitions.bus_walk.20.newOver` | `762` |
| 7 | 1,351人 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=4].changed.bus_walk.thresholds.20.over` | `1351` |
| 8 | 70投票区 | 本文 | `counts.districts` | `70` |
| 8 | 5候補 | 本文 | `assumptions.candidateCount` | `5` |
| 8 | 350案 | 本文 | `counts.closureOptions` | `350` |
| 8 | 58 | 本文 | `verification.testsPassed` | `58` |
| 8 | 58件 | 本文 | `verification.testsTotal` | `58` |
| 8 | 23項目 | 本文 | `verification.browserChecks` | `23` |
| 8 | 390px | 本文 | `verification.overflow390Px` | `0` |
| 8 | 0 | 本文 | `verification.overflow390Px` | `0` |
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
| 9 | 74ファイル | 本文 | `verification.apiFiles` | `74` |
| 9 | closure:5:6 | 本文 | [振替案の配布データ](../site/api/v1/closure/5.json) の `candidates[destinationId=6].evidenceId` | `"closure:5:6"` |
| 10 | 2027-03-31 | 本文 | `feed.end` | `"2027-03-31"` |
| 10 | 11頁 | 本文 | [SOURCES.md の数値行](SOURCES.md#supplement-page) | `"11"` |
| 11 | 2026-12-13 | 本文 | `dataVersion.retrievedOn` | `"2026-12-13"` |
| 11 | fb6939a34f37 | 本文 | `dataVersion.sha256Prefix` | `"fb6939a34f37"` |
| 11 | 4.0 | 本文 | [SOURCES.md の数値行](SOURCES.md#cc-by-version) | `"4.0"` |
| 11 | 4.0 | 本文 | [SOURCES.md の数値行](SOURCES.md#cc-by-version) | `"4.0"` |
| 11 | 第54区 | 本文 | [SOURCES.md の数値行](SOURCES.md#district-without-place) | `"54"` |
| 11 | 70投票区 | 本文 | `counts.districts` | `70` |
| 11 | 350案 | 本文 | `counts.closureOptions` | `350` |
| 11 | 65歳以上 | 本文 | `assumptions.minimumAge` | `65` |
| 11 | 115,270人 | 本文 | `counts.municipalPopulation` | `115270` |
| 11 | 115,019人 | 本文 | `counts.estimatedPopulation` | `115019` |
| 11 | 251人 | 本文 | `counts.populationOutsideEstimate` | `251` |
| 11 | 493人 | 本文 | `baseline.bus_walk.uncalculated` | `493` |
<!-- numbers:end -->
