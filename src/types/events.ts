export type EventData = Record<string, unknown>;

export interface EventPayload {
  event: string;
  data: EventData;
}

export interface EventSendOptions {
  wait?: boolean;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean>;
}

export interface EventsIngestResponse {
  successful_rows: number;
  quarantined_rows: number;
  [key: string]: unknown;
}
