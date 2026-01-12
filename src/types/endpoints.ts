import type { TinybirdRequestOptions } from "./client.js";

export type EndpointQuery = Record<string, string | number | boolean>;

export type EndpointResponseFormat = "json" | "csv" | "ndjson";

export interface EndpointRequestOptions extends TinybirdRequestOptions {
  headers?: Record<string, string>;
  query?: EndpointQuery;
  format?: EndpointResponseFormat;
}

export interface EndpointPostOptions extends EndpointRequestOptions {
  body?: Record<string, unknown> | string;
}
