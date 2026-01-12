import type { TinybirdRequestOptions } from "./client.js";

export type EventData = Record<string, unknown>;

export interface EventPayload<TData extends EventData = EventData> {
  event: string;
  data: TData;
}

export interface EventSendOptions extends TinybirdRequestOptions {
  wait?: boolean;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean>;
}

export interface EventsIngestResponse {
  successful_rows: number;
  quarantined_rows: number;
  [key: string]: unknown;
}
