import type {
  EndpointPostOptions,
  EndpointQuery,
  EndpointRequestOptions,
  EndpointResponseFormat
} from "../types/endpoints.js";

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
    throw new Error(`Failed to parse JSON response: ${message}`);
  }
};

export class EndpointClient {
  private readonly token: string;
  private readonly baseUrl: string;
  private readonly name: string;

  constructor(token: string, name: string, baseUrl?: string) {
    if (!token || token.trim().length === 0) {
      throw new Error("Tinybird token must be provided.");
    }

    if (!name || name.trim().length === 0) {
      throw new Error("Endpoint name must be a non-empty string.");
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

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${this.token}`,
        ...options?.headers
      }
    });

    const parsed = await parseResponse(response, format);

    if (!response.ok) {
      const body = parsed ? JSON.stringify(parsed) : "";
      throw new Error(`Tinybird Endpoint API error (${response.status}): ${body}`);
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

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        ...(bodyIsJson ? { "Content-Type": "application/json" } : {}),
        ...headers
      },
      body: resolvedBody
    });

    const parsed = await parseResponse(response, format);

    if (!response.ok) {
      const bodyText = parsed ? JSON.stringify(parsed) : "";
      throw new Error(`Tinybird Endpoint API error (${response.status}): ${bodyText}`);
    }

    return parsed as TResponse;
  }
}
