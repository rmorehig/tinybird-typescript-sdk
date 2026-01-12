import type {
  EndpointPostOptions,
  EndpointQuery,
  EndpointRequestOptions,
  EndpointResponseFormat
} from "../types/endpoints.js";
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


const buildQuery = (url: URL, query?: EndpointQuery): void => {
  if (!query) {
    return;
  }

  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, String(value));
  }
};

const resolveEndpointPath = (name: string, format?: EndpointResponseFormat): string => {
  const resolvedFormat = format ?? "json";
  return `/v0/pipes/${encodeURIComponent(name)}.${resolvedFormat}`;
};

const parseResponse = async (
  response: Response,
  format: EndpointResponseFormat
): Promise<unknown> => {
  const text = await response.text();
  if (!text) {
    return null;
  }

  if (format !== "json") {
    return text;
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

export class EndpointClient {
  private readonly token: string;
  private readonly baseUrl: string;
  private readonly name: string;
  private readonly timeoutMs: number | undefined;
  private readonly retry: TinybirdRetryOptions | undefined;
  private readonly fetch: typeof fetch | undefined;

  constructor(
    token: string,
    name: string,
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

    if (!name || name.trim().length === 0) {
      throw new TinybirdValidationError("Endpoint name must be a non-empty string.");
    }

    this.token = token;
    this.name = name;
    this.baseUrl = options.baseUrl ?? DEFAULT_BASE_URL;
    this.timeoutMs = options.timeoutMs;
    this.retry = options.retry;
    this.fetch = options.fetch;
  }

  async get<TResponse = unknown>(
    query?: EndpointQuery,
    options?: EndpointRequestOptions
  ): Promise<TResponse> {
    const format = options?.format ?? "json";
    const url = new URL(
      resolveEndpointPath(this.name, format),
      options?.baseUrl ?? this.baseUrl
    );
    buildQuery(url, query ?? options?.query);

    let response: Response;
    try {
      response = await requestWithRetry(
        url.toString(),
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${this.token}`,
            ...options?.headers
          }
        },
        resolveHttpOptions(
          { timeoutMs: this.timeoutMs, retry: this.retry, fetch: this.fetch },
          options
        )
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown network error";
      throw new TinybirdNetworkError(
        `Network error while calling Tinybird Endpoint API: ${message}`,
        { cause: error }
      );
    }

    const parsed = await parseResponse(response, format);

    if (!response.ok) {
      throw buildHttpError(response, parsed, "Tinybird Endpoint API");
    }

    return parsed as TResponse;
  }

  async post<TResponse = unknown>(
    query?: EndpointQuery,
    options?: EndpointPostOptions
  ): Promise<TResponse> {
    const format = options?.format ?? "json";
    const url = new URL(
      resolveEndpointPath(this.name, format),
      options?.baseUrl ?? this.baseUrl
    );
    buildQuery(url, query ?? options?.query);

    const { body, headers } = options ?? {};
    const bodyIsJson = body !== undefined && typeof body !== "string";
    const resolvedBody =
      body === undefined ? null : bodyIsJson ? JSON.stringify(body) : body;

    let response: Response;
    try {
      response = await requestWithRetry(
        url.toString(),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.token}`,
            ...(bodyIsJson ? { "Content-Type": "application/json" } : {}),
            ...headers
          },
          body: resolvedBody
        },
        resolveHttpOptions(
          { timeoutMs: this.timeoutMs, retry: this.retry, fetch: this.fetch },
          options
        )
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown network error";
      throw new TinybirdNetworkError(
        `Network error while calling Tinybird Endpoint API: ${message}`,
        { cause: error }
      );
    }

    const parsed = await parseResponse(response, format);

    if (!response.ok) {
      throw buildHttpError(response, parsed, "Tinybird Endpoint API");
    }

    return parsed as TResponse;
  }
}
