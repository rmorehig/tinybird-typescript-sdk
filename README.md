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

## Type-safe event payloads

```ts
type PageViewEvent = {
  url: string;
  user_id: string;
  referrer?: string;
};

await client.events.send<PageViewEvent>({
  event: "page_views",
  data: {
    url: "/",
    user_id: "123",
    referrer: "newsletter"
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

type SalesSummaryResponse = {
  data: Array<{ total: number }>;
  meta?: { rows: number };
};

const typedResult = await client
  .endpoint("sales_summary")
  .get<SalesSummaryResponse>({ date: "2024-01-01" });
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

## Configuration

Defaults:
- Base URL: `https://api.tinybird.co`
- Timeout: 10 seconds (set `timeoutMs: 0` to disable)
- Retries: none

```ts
import { TinybirdClient } from "tinybird-typescript-sdk";

const client = new TinybirdClient({
  token: process.env.TINYBIRD_TOKEN ?? "",
  baseUrl: "https://api.tinybird.co",
  timeoutMs: 15000,
  retry: {
    retries: 2,
    backoffMs: 200,
    maxBackoffMs: 2000
  }
});
```

Per-request overrides are available on events and endpoint calls:

```ts
await client.events.send(
  { event: "page_views", data: { url: "/" } },
  { timeoutMs: 5000, retry: { retries: 1 }, baseUrl: "https://custom.tinybird.co" }
);

await client
  .endpoint("sales_summary")
  .get({ date: "2024-01-01" }, { timeoutMs: 3000 });
```
