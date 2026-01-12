import { afterEach, describe, expect, it, vi } from "vitest";
import { TinybirdClient } from "../client.js";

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
    ).rejects.toThrow("Event name must be a non-empty string.");

    await expect(
      client.events.send({ event: "page_views", data: [] as unknown as object })
    ).rejects.toThrow("Event data must be a JSON object.");
  });
});
