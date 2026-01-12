import type {
  EventData,
  EventPayload,
  EventSendOptions,
  EventsIngestResponse
} from "../types/events.js";
import type { TinybirdRetryOptions } from "../types/client.js";
import {
  TinybirdApiError,
  TinybirdAuthError,
  TinybirdNetworkError,
  TinybirdValidationError,
  getRequestId
} from "../errors/index.js";
import type { TinybirdErrorDetails } from "../errors/index.js";
import {
  DEFAULT_BASE_URL,
  requestWithRetry,
  type HttpRequestOptions
} from "../http/client.js";
import { assertEventBatch, assertEventPayload } from "./validation.js";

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
    const requestId = getRequestId(response.headers);
    const details: TinybirdErrorDetails & {
      status: number;
      payload: string;
      cause: unknown;
    } = {
      status: response.status,
      payload: text,
      cause: error
    };
    if (requestId) {
      details.requestId = requestId;
    }
    throw new TinybirdApiError(`Failed to parse JSON response: ${message}`, details);
  }
};

const buildHttpError = (
  response: Response,
  payload: unknown,
  context: string
): TinybirdApiError | TinybirdAuthError => {
  const status = response.status;
  const requestId = getRequestId(response.headers);
  const message = `${context} error (${status}).`;
  const details: { status: number; payload?: unknown; requestId?: string } = {
    status
  };
  if (payload !== undefined) {
    details.payload = payload;
  }
  if (requestId) {
    details.requestId = requestId;
  }
  if (status === 401 || status === 403) {
    return new TinybirdAuthError(`${context} authentication failed (${status}).`, details);
  }
  return new TinybirdApiError(message, details);
};

const resolveHttpOptions = (
  options: {
    timeoutMs: number | undefined;
    retry: TinybirdRetryOptions | undefined;
    fetch: typeof fetch | undefined;
  },
  overrides?: {
    timeoutMs?: number;
    retry?: TinybirdRetryOptions;
    fetch?: typeof fetch;
  }
): HttpRequestOptions => {
  const timeoutMs = overrides?.timeoutMs ?? options.timeoutMs;
  const retry = overrides?.retry ?? options.retry;
  const fetch = overrides?.fetch ?? options.fetch;
  return {
    ...(timeoutMs !== undefined ? { timeoutMs } : {}),
    ...(retry !== undefined ? { retry } : {}),
    ...(fetch !== undefined ? { fetch } : {})
  };
};

export class EventsClient {
  private readonly token: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number | undefined;
  private readonly retry: TinybirdRetryOptions | undefined;
  private readonly fetch: typeof fetch | undefined;

  constructor(
    token: string,
    options: {
      baseUrl?: string;
      timeoutMs?: number;
      retry?: TinybirdRetryOptions;
      fetch?: typeof fetch;
    } = {}
  ) {
    if (!token || token.trim().length === 0) {
      throw new TinybirdValidationError("Tinybird token must be provided.");
    }

    this.token = token;
    this.baseUrl = options.baseUrl ?? DEFAULT_BASE_URL;
    this.timeoutMs = options.timeoutMs;
    this.retry = options.retry;
    this.fetch = options.fetch;
  }

  async send<TData extends EventData = EventData>(
    payload: EventPayload<TData>,
    options?: EventSendOptions
  ): Promise<EventsIngestResponse> {
    assertEventPayload(payload);

    const url = new URL("/v0/events", options?.baseUrl ?? this.baseUrl);
    url.searchParams.set("name", payload.event);
    if (options?.wait !== undefined) {
      url.searchParams.set("wait", String(options.wait));
    }
    buildQuery(url, options?.query);

    let response: Response;
    try {
      response = await requestWithRetry(
        url.toString(),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.token}`,
            "Content-Type": "application/json",
            ...options?.headers
          },
          body: JSON.stringify(payload.data)
        },
        resolveHttpOptions(
          { timeoutMs: this.timeoutMs, retry: this.retry, fetch: this.fetch },
          options
        )
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown network error";
      throw new TinybirdNetworkError(`Network error while calling Events API: ${message}`, {
        cause: error
      });
    }

    const parsed = await parseJson(response);

    if (!response.ok) {
      throw buildHttpError(response, parsed, "Tinybird Events API");
    }

    return parsed as EventsIngestResponse;
  }

  async sendBatch<TData extends EventData = EventData>(
    payloads: Array<EventPayload<TData>>,
    options?: EventSendOptions
  ): Promise<EventsIngestResponse> {
    assertEventBatch(payloads);

    const [first] = payloads;
    if (!first) {
      throw new Error("Event batch must include at least one event.");
    }

    const url = new URL("/v0/events", options?.baseUrl ?? this.baseUrl);
    url.searchParams.set("name", first.event);
    if (options?.wait !== undefined) {
      url.searchParams.set("wait", String(options.wait));
    }
    buildQuery(url, options?.query);

    const body = `${payloads
      .map((payload) => JSON.stringify(payload.data))
      .join("\n")}\n`;

    let response: Response;
    try {
      response = await requestWithRetry(
        url.toString(),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.token}`,
            "Content-Type": "application/x-ndjson",
            ...options?.headers
          },
          body
        },
        resolveHttpOptions(
          { timeoutMs: this.timeoutMs, retry: this.retry, fetch: this.fetch },
          options
        )
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown network error";
      throw new TinybirdNetworkError(`Network error while calling Events API: ${message}`, {
        cause: error
      });
    }

    const parsed = await parseJson(response);

    if (!response.ok) {
      throw buildHttpError(response, parsed, "Tinybird Events API");
    }

    return parsed as EventsIngestResponse;
  }
}
