export const cityPage = 'https://www.city.takamatsu.kagawa.jp/kurashi/shinotorikumi/senkyo/oshirase/ichiran.html';
const cityTerms = 'https://opendata.smartcity-takamatsu.jp/odp/tos/';
const censusTerms = 'https://www.e-stat.go.jp/terms-of-use';
const busPage = 'https://www.kotoden.co.jp/publichtm/gtfs/index.html';
const cc = 'CC BY 4.0';
const estat = 'e-Stat 利用規約';
const cityQuote = 'クリエイティブ・コモンズ・ライセンス表示4.0国際 ライセンス';
const estatQuote = 'コンテンツを利用する際は出典を記載してください。';
const n03Page = 'https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2026.html';
const entry = (id, file, title, url, page, termsUrl, license, quote, processing) =>
  ({ id, file, title, url, page, termsUrl, license, quote, processing });

export const sources = [
  entry('polling', 'polling.csv', '高松市オープンデータ「投票所一覧」',
    'https://opendata.takamatsu-fact.com/polling_place_list/data.csv',
    'https://opendata.smartcity-takamatsu.jp/ckan/dataset/polling_place_list', cityTerms, cc, cityQuote,
    '投票区ID・施設名・施設位置を抽出。第63区の旧会場を補正。'),
  entry('library', 'library.csv', '高松市オープンデータ「図書館」',
    'https://opendata.takamatsu-fact.com/library/data.csv',
    'https://opendata.smartcity-takamatsu.jp/ckan/dataset/library', cityTerms, cc, cityQuote,
    '第63区に国分寺図書館の施設位置を採用。'),
  entry('district-pdf', 'districts.pdf', '高松市「投票区・投票所一覧表」令和8年8月現在',
    cityPage.replace('ichiran.html', 'ichiran.files/202608itiran.pdf'), cityPage,
    'https://www.city.takamatsu.kagawa.jp/homepage/thissite.html', 'オープンライセンス未確認',
    '無断で転用・引用することはできません。',
    '区域欄をローカルの集計入力に使用。第54区は「―」。'),
  entry('census', 'census.csv', '総務省統計局「令和2年国勢調査 小地域集計 第3表（香川県）」',
    'https://www.e-stat.go.jp/stat-search/file-download?statInfId=000032163635&fileKind=1',
    'https://www.e-stat.go.jp/stat-search/files?layout=dataset&stat_infid=000032163635',
    censusTerms, estat, estatQuote, '高松市・総数・65歳以上を抽出し、投票区単位に推計。'),
  entry('areas', 'areas.zip', '総務省統計局・統計GIS「令和2年国勢調査 町丁・字等別境界（高松市）」',
    'https://www.e-stat.go.jp/gis/statmap-search/data?dlserveyId=A002005212020&code=37201&coordSys=1&format=shape&downloadType=5&datum=2011',
    'https://www.e-stat.go.jp/help/data-definition-information/download', censusTerms, estat, estatQuote,
    '境界から小地域の面積重心を計算。'),
  entry('bus', 'kotoden.zip', 'ことでんバス株式会社「GTFS-JP」',
    'https://www.kotoden.co.jp/publichtm/gtfs/gtfsdata/latest/gtfs_kb.zip', busPage, busPage, cc,
    'この作品はクリエイティブ・コモンズ 表示 4.0 国際 ライセンスの下に提供されています。',
    '代表日の日曜ダイヤを直通便の検索に利用し、地図用に停留所の位置を抽出。'),
  entry('city', 'city.zip', '国土交通省「国土数値情報（行政区域データ）2026年版」',
    'https://nlftp.mlit.go.jp/ksj/gml/data/N03/N03-2026/N03-20260101_37_GML.zip', n03Page,
    'https://nlftp.mlit.go.jp/ksj/other/agreement.html', cc, 'オープンデータ（CC_BY_4.0）',
    '香川県データから高松市の行政界を抽出し、描画用に簡略化。')
];
