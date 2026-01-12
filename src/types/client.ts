export interface TinybirdRetryOptions {
  retries?: number;
  backoffMs?: number;
  maxBackoffMs?: number;
}

export interface TinybirdRequestOptions {
  baseUrl?: string;
  timeoutMs?: number;
  retry?: TinybirdRetryOptions;
  fetch?: typeof fetch;
}

export interface TinybirdClientOptions extends TinybirdRequestOptions {
  token: string;
}
