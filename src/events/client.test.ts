import { afterEach, describe, expect, it, vi } from "vitest";
import { TinybirdClient } from "../client.js";
import {
  TinybirdAuthError,
  TinybirdNetworkError,
  TinybirdValidationError
} from "../errors/index.js";

const createResponse = (body: unknown, status = 202) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });

describe("EventsClient", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends a single event with auth and JSON body", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(createResponse({ successful_rows: 1, quarantined_rows: 0 }));
    vi.stubGlobal("fetch", fetchMock);

    const client = new TinybirdClient({ token: "test-token" });

    await client.events.send(
      { event: "page_views", data: { url: "/" } },
      { wait: true }
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toContain("/v0/events?name=page_views&wait=true");
    expect(options).toMatchObject({
      method: "POST",
      headers: {
        Authorization: "Bearer test-token",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ url: "/" })
    });
  });

  it("sends a batch of events as NDJSON", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(createResponse({ successful_rows: 2, quarantined_rows: 0 }));
    vi.stubGlobal("fetch", fetchMock);

    const client = new TinybirdClient({ token: "test-token" });

    await client.events.sendBatch([
      { event: "page_views", data: { url: "/" } },
      { event: "page_views", data: { url: "/pricing" } }
    ]);

    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toContain("/v0/events?name=page_views");
    expect(options?.headers).toMatchObject({
      Authorization: "Bearer test-token",
      "Content-Type": "application/x-ndjson"
    });
    expect(options?.body).toBe(
      `${JSON.stringify({ url: "/" })}\n${JSON.stringify({ url: "/pricing" })}\n`
    );
  });

  it("rejects batches with mixed event names", async () => {
    const client = new TinybirdClient({ token: "test-token" });

    await expect(
      client.events.sendBatch([
        { event: "page_views", data: { url: "/" } },
        { event: "signups", data: { plan: "pro" } }
      ])
    ).rejects.toThrow("All events in a batch must target the same event name.");
  });

  it("validates event payloads", async () => {
    const client = new TinybirdClient({ token: "test-token" });

    await expect(
      client.events.send({ event: "", data: { url: "/" } })
    ).rejects.toBeInstanceOf(TinybirdValidationError);

    await expect(
      client.events.send({ event: "page_views", data: [] as unknown as object })
    ).rejects.toBeInstanceOf(TinybirdValidationError);
  });

  it("throws auth errors for unauthorized responses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(createResponse({ error: "unauthorized" }, 401));
    vi.stubGlobal("fetch", fetchMock);

    const client = new TinybirdClient({ token: "test-token" });

    await expect(
      client.events.send({ event: "page_views", data: { url: "/" } })
    ).rejects.toBeInstanceOf(TinybirdAuthError);
  });

  it("wraps network errors consistently", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("socket hang up"));
    vi.stubGlobal("fetch", fetchMock);

    const client = new TinybirdClient({ token: "test-token" });

    await expect(
      client.events.send({ event: "page_views", data: { url: "/" } })
    ).rejects.toBeInstanceOf(TinybirdNetworkError);
  });

  it("retries failed requests when configured", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("temporary failure"))
      .mockResolvedValueOnce(
        createResponse({ successful_rows: 1, quarantined_rows: 0 })
      );
    vi.stubGlobal("fetch", fetchMock);

    const client = new TinybirdClient({
      token: "test-token",
      retry: { retries: 1, backoffMs: 1, maxBackoffMs: 1 }
    });

    await client.events.send({ event: "page_views", data: { url: "/" } });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("allows per-request base URL overrides", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(createResponse({ successful_rows: 1, quarantined_rows: 0 }));
    vi.stubGlobal("fetch", fetchMock);

    const client = new TinybirdClient({ token: "test-token" });

    await client.events.send(
      { event: "page_views", data: { url: "/" } },
      { baseUrl: "https://custom.tinybird.co" }
    );

    const [url] = fetchMock.mock.calls[0] ?? [];
    expect(url).toContain("https://custom.tinybird.co/v0/events?name=page_views");
  });
});
