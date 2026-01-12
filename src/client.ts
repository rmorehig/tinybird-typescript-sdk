import { EventsClient } from "./events/client.js";
import type { TinybirdClientOptions } from "./types/client.js";

export class TinybirdClient {
  readonly events: EventsClient;

  constructor(options: TinybirdClientOptions) {
    this.events = new EventsClient(options.token, options.baseUrl);
  }
}
