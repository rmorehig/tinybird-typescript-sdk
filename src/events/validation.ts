import { TinybirdValidationError } from "../errors/index.js";
import type { EventPayload } from "../types/events.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const assertEventPayload = <TData extends Record<string, unknown>>(
  payload: EventPayload<TData>
): void => {
  if (typeof payload.event !== "string" || payload.event.trim().length === 0) {
    throw new TinybirdValidationError("Event name must be a non-empty string.");
  }

  if (!isRecord(payload.data)) {
    throw new TinybirdValidationError("Event data must be a JSON object.");
  }
};

export const assertEventBatch = <TData extends Record<string, unknown>>(
  payloads: Array<EventPayload<TData>>
): void => {
  if (!Array.isArray(payloads) || payloads.length === 0) {
    throw new TinybirdValidationError("Event batch must be a non-empty array.");
  }

  const [first] = payloads;
  if (!first) {
    throw new TinybirdValidationError("Event batch must include at least one event.");
  }

  assertEventPayload(first);

  for (const payload of payloads.slice(1)) {
    assertEventPayload(payload);
    if (payload.event !== first.event) {
      throw new TinybirdValidationError(
        "All events in a batch must target the same event name."
      );
    }
  }
};
