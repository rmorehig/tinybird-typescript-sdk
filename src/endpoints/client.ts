import type {
  EndpointPostOptions,
  EndpointQuery,
  EndpointRequestOptions,
  EndpointResponseFormat
} from "../types/endpoints.js";
import {
  TinybirdApiError,
  TinybirdAuthError,
  TinybirdNetworkError,
  TinybirdValidationError,
  getRequestId
} from "../errors/index.js";
import type { TinybirdErrorDetails } from "../errors/index.js";

const DEFAULT_BASE_URL = "https://api.tinybird.co";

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

export class EndpointClient {
  private readonly token: string;
  private readonly baseUrl: string;
  private readonly name: string;

  constructor(token: string, name: string, baseUrl?: string) {
    if (!token || token.trim().length === 0) {
      throw new TinybirdValidationError("Tinybird token must be provided.");
    }

    if (!name || name.trim().length === 0) {
      throw new TinybirdValidationError("Endpoint name must be a non-empty string.");
    }

    this.token = token;
    this.name = name;
    this.baseUrl = baseUrl ?? DEFAULT_BASE_URL;
  }

  async get<TResponse = unknown>(
    query?: EndpointQuery,
    options?: EndpointRequestOptions
  ): Promise<TResponse> {
    const format = options?.format ?? "json";
    const url = new URL(resolveEndpointPath(this.name, format), this.baseUrl);
    buildQuery(url, query ?? options?.query);

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.token}`,
          ...options?.headers
        }
      });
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
    const url = new URL(resolveEndpointPath(this.name, format), this.baseUrl);
    buildQuery(url, query ?? options?.query);

    const { body, headers } = options ?? {};
    const bodyIsJson = body !== undefined && typeof body !== "string";
    const resolvedBody =
      body === undefined ? null : bodyIsJson ? JSON.stringify(body) : body;

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          ...(bodyIsJson ? { "Content-Type": "application/json" } : {}),
          ...headers
        },
        body: resolvedBody
      });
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
