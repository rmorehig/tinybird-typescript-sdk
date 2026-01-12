import type {
  EventPayload,
  EventSendOptions,
  EventsIngestResponse
} from "../types/events.js";
import { assertEventBatch, assertEventPayload } from "./validation.js";

const DEFAULT_BASE_URL = "https://api.tinybird.co";

const buildQuery = (url: URL, query?: Record<string, string | number | boolean>): void => {
  if (!query) {
    return;
  }

  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, String(value));
  }
};

const parseJson = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown JSON error";
    throw new Error(`Failed to parse JSON response: ${message}`);
  }
};

export class EventsClient {
  private readonly token: string;
  private readonly baseUrl: string;

  constructor(token: string, baseUrl?: string) {
    if (!token || token.trim().length === 0) {
      throw new Error("Tinybird token must be provided.");
    }

    this.token = token;
    this.baseUrl = baseUrl ?? DEFAULT_BASE_URL;
  }

  async send(
    payload: EventPayload,
    options?: EventSendOptions
  ): Promise<EventsIngestResponse> {
    assertEventPayload(payload);

    const url = new URL("/v0/events", this.baseUrl);
    url.searchParams.set("name", payload.event);
    if (options?.wait !== undefined) {
      url.searchParams.set("wait", String(options.wait));
    }
    buildQuery(url, options?.query);

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
        ...options?.headers
      },
      body: JSON.stringify(payload.data)
    });

    const parsed = await parseJson(response);

    if (!response.ok) {
      const body = parsed ? JSON.stringify(parsed) : "";
      throw new Error(`Tinybird Events API error (${response.status}): ${body}`);
    }

    return parsed as EventsIngestResponse;
  }

  async sendBatch(
    payloads: EventPayload[],
    options?: EventSendOptions
  ): Promise<EventsIngestResponse> {
    assertEventBatch(payloads);

    const [first] = payloads;
    if (!first) {
      throw new Error("Event batch must include at least one event.");
    }

    const url = new URL("/v0/events", this.baseUrl);
    url.searchParams.set("name", first.event);
    if (options?.wait !== undefined) {
      url.searchParams.set("wait", String(options.wait));
    }
    buildQuery(url, options?.query);

    const body = `${payloads
      .map((payload) => JSON.stringify(payload.data))
      .join("\n")}\n`;

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/x-ndjson",
        ...options?.headers
      },
      body
    });

    const parsed = await parseJson(response);

    if (!response.ok) {
      const bodyText = parsed ? JSON.stringify(parsed) : "";
      throw new Error(`Tinybird Events API error (${response.status}): ${bodyText}`);
    }

    return parsed as EventsIngestResponse;
  }
}
