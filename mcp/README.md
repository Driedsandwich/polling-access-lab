# MCP 接続方法

リポジトリのルートで `npm ci` を行い、`node mcp/server.mjs` で起動できます。標準入出力（stdio）を使うローカルサーバーです。各道具は同梱済みの投票区集計を読みます。

Claude Desktop などの stdio クライアントの設定例です。絶対パスは実際の設置場所に置き換えてください。GUI が Node.js を見つけられない場合は `command` もフルパスで示せます。

```json
{
  "mcpServers": {
    "polling-access-lab": {
      "command": "node",
      "args": ["/path/to/polling-access-lab/mcp/server.mjs"]
    }
  }
}
```

| 道具 | 引数 | 返す内容 |
| --- | --- | --- |
| `list_polling_places` | なし | 投票所ID、施設名、緯度経度、出典 |
| `district_access` | `district_id`、任意で `threshold_minutes` と `mode` | 現状の人口・片道時間の分位・基準超過と未算定 |
| `simulate_closure` | `closed_id`、`destination_id`、任意で `threshold_minutes` と `mode` | 1投票区と高松市全体の現状・変更案。基準を新たに超える人数、超過の解消、未算定の変化 |

既定は `threshold_minutes: 20`、`mode: "bus_walk"`。基準は15・20・30分、移動手段は `walk` または `bus_walk`。代替先は5候補から選びます。静的な閉鎖ファイル（例 `site/api/v1/closure/5.json`）で候補の ID を確認できます。結果に版、条件、出典、根拠 ID を付けています。
