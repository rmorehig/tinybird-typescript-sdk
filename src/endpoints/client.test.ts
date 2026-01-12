import { afterEach, describe, expect, it, vi } from "vitest";
import { TinybirdClient } from "../client.js";

const createJsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });

const createTextResponse = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: { "Content-Type": "text/csv" }
  });

describe("EndpointClient", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("queries an endpoint with query parameters and parses JSON", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(createJsonResponse({ data: [{ count: 2 }] }));
    vi.stubGlobal("fetch", fetchMock);

    const client = new TinybirdClient({ token: "test-token" });

    const result = await client.endpoint("analytics").get({ limit: 10, cache: true });

    expect(result).toEqual({ data: [{ count: 2 }] });
    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toContain("/v0/pipes/analytics.json?limit=10&cache=true");
    expect(options).toMatchObject({
      method: "GET",
      headers: {
        Authorization: "Bearer test-token"
      }
    });
  });

  it("supports POST requests with JSON body and format selection", async () => {
    const fetchMock = vi.fn().mockResolvedValue(createTextResponse("col\n1"));
    vi.stubGlobal("fetch", fetchMock);

    const client = new TinybirdClient({ token: "test-token" });

    const result = await client
      .endpoint("analytics")
      .post({ source: "sdk" }, { format: "csv", body: { filter: "active" } });

    expect(result).toBe("col\n1");
    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toContain("/v0/pipes/analytics.csv?source=sdk");
    expect(options).toMatchObject({
      method: "POST",
      headers: {
        Authorization: "Bearer test-token",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ filter: "active" })
    });
  });

  it("accepts query parameters from options", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(createJsonResponse({ data: [{ value: 1 }] }));
    vi.stubGlobal("fetch", fetchMock);

    const client = new TinybirdClient({ token: "test-token" });

    await client.endpoint("metrics").get(undefined, { query: { tag: "core" } });

    const [url] = fetchMock.mock.calls[0] ?? [];
    expect(url).toContain("/v0/pipes/metrics.json?tag=core");
  });
});
