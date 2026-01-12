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

## Query a published endpoint

```ts
import { TinybirdClient } from "tinybird-typescript-sdk";

const client = new TinybirdClient({
  token: process.env.TINYBIRD_TOKEN ?? ""
});

const result = await client
  .endpoint("sales_summary")
  .get<{ data: Array<{ total: number }> }>({ date: "2024-01-01" });
```

## Query with POST and custom format

```ts
const csv = await client.endpoint("sales_summary").post(
  { region: "emea" },
  { format: "csv", body: { min_total: 100 } }
);
```

## Error handling

```ts
import {
  TinybirdApiError,
  TinybirdAuthError,
  TinybirdNetworkError,
  TinybirdValidationError
} from "tinybird-typescript-sdk";

try {
  await client.endpoint("sales_summary").get();
} catch (error) {
  if (error instanceof TinybirdAuthError) {
    console.error("Auth failed", error.status, error.requestId);
  } else if (error instanceof TinybirdNetworkError) {
    console.error("Network issue", error.cause);
  } else if (error instanceof TinybirdApiError) {
    console.error("API error", error.status, error.payload);
  } else if (error instanceof TinybirdValidationError) {
    console.error("Validation error", error.message);
  }
}
```
