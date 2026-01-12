import { EndpointClient } from "./endpoints/client.js";
import { EventsClient } from "./events/client.js";
import type { TinybirdClientOptions } from "./types/client.js";

export class TinybirdClient {
  readonly events: EventsClient;
  private readonly token: string;
  private readonly baseUrl: string | undefined;

  constructor(options: TinybirdClientOptions) {
    this.token = options.token;
    this.baseUrl = options.baseUrl;
    this.events = new EventsClient(this.token, this.baseUrl);
  }

  endpoint(name: string): EndpointClient {
    return new EndpointClient(this.token, name, this.baseUrl);
  }
}
