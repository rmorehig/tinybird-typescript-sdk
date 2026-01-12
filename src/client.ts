import { EndpointClient } from "./endpoints/client.js";
import { EventsClient } from "./events/client.js";
import type { TinybirdClientOptions, TinybirdRetryOptions } from "./types/client.js";

export class TinybirdClient {
  readonly events: EventsClient;
  private readonly token: string;
  private readonly baseUrl: string | undefined;
  private readonly timeoutMs: number | undefined;
  private readonly retry: TinybirdRetryOptions | undefined;
  private readonly fetch: typeof fetch | undefined;

  constructor(options: TinybirdClientOptions) {
    this.token = options.token;
    this.baseUrl = options.baseUrl;
    this.timeoutMs = options.timeoutMs;
    this.retry = options.retry;
    this.fetch = options.fetch;
    const sharedOptions = {
      ...(this.baseUrl !== undefined ? { baseUrl: this.baseUrl } : {}),
      ...(this.timeoutMs !== undefined ? { timeoutMs: this.timeoutMs } : {}),
      ...(this.retry !== undefined ? { retry: this.retry } : {}),
      ...(this.fetch !== undefined ? { fetch: this.fetch } : {})
    };
    this.events = new EventsClient(this.token, sharedOptions);
  }

  endpoint(name: string): EndpointClient {
    const sharedOptions = {
      ...(this.baseUrl !== undefined ? { baseUrl: this.baseUrl } : {}),
      ...(this.timeoutMs !== undefined ? { timeoutMs: this.timeoutMs } : {}),
      ...(this.retry !== undefined ? { retry: this.retry } : {}),
      ...(this.fetch !== undefined ? { fetch: this.fetch } : {})
    };
    return new EndpointClient(this.token, name, sharedOptions);
  }
}
