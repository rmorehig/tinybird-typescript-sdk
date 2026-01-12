# Tinybird TypeScript SDK

## Quickstart

```ts
import { TinybirdClient } from "tinybird-typescript-sdk";

const client = new TinybirdClient({
  token: process.env.TINYBIRD_TOKEN ?? ""
});

await client.events.send({
  event: "page_views",
  data: {
    url: "/",
    user_id: "123"
  }
});
```

## Send a batch of events

```ts
import { TinybirdClient } from "tinybird-typescript-sdk";

const client = new TinybirdClient({
  token: process.env.TINYBIRD_TOKEN ?? ""
});

await client.events.sendBatch([
  {
    event: "page_views",
    data: { url: "/" }
  },
  {
    event: "page_views",
    data: { url: "/pricing" }
  }
]);
```

## Event ingestion options

```ts
await client.events.send(
  { event: "page_views", data: { url: "/" } },
  {
    wait: true,
    headers: {
      "X-Request-Id": "ingest-123"
    }
  }
);
```
