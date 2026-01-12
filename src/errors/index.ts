export interface TinybirdErrorDetails {
  status?: number;
  requestId?: string;
  payload?: unknown;
  cause?: unknown;
}

export class TinybirdError extends Error {
  readonly status?: number;
  readonly requestId?: string;
  readonly payload?: unknown;
  readonly cause?: unknown;

  constructor(message: string, details: TinybirdErrorDetails = {}) {
    super(message);
    this.name = new.target.name;
    if ("status" in details) {
      this.status = details.status;
    }
    if ("requestId" in details) {
      this.requestId = details.requestId;
    }
    if ("payload" in details) {
      this.payload = details.payload;
    }
    if ("cause" in details) {
      this.cause = details.cause;
    }
  }
}

export class TinybirdNetworkError extends TinybirdError {}

export class TinybirdAuthError extends TinybirdError {}

export class TinybirdApiError extends TinybirdError {}

export class TinybirdValidationError extends TinybirdError {}

export const getRequestId = (headers: Headers): string | undefined => {
  const candidates = ["x-request-id", "x-tinybird-request-id"];
  for (const header of candidates) {
    const value = headers.get(header);
    if (value) {
      return value;
    }
  }
  return undefined;
};
