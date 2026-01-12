import type { TinybirdRetryOptions } from "../types/client.js";

export const DEFAULT_BASE_URL = "https://api.tinybird.co";
const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_RETRY_OPTIONS: Required<TinybirdRetryOptions> = {
  retries: 0,
  backoffMs: 200,
  maxBackoffMs: 2000
};

export interface HttpRequestOptions {
  timeoutMs?: number;
  retry?: TinybirdRetryOptions;
  fetch?: typeof fetch;
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const resolveRetryOptions = (
  retry?: TinybirdRetryOptions
): Required<TinybirdRetryOptions> => ({
  retries: retry?.retries ?? DEFAULT_RETRY_OPTIONS.retries,
  backoffMs: retry?.backoffMs ?? DEFAULT_RETRY_OPTIONS.backoffMs,
  maxBackoffMs: retry?.maxBackoffMs ?? DEFAULT_RETRY_OPTIONS.maxBackoffMs
});

const isRetryableStatus = (status: number): boolean =>
  status === 408 || status === 429 || status >= 500;

const fetchWithTimeout = async (
  fetcher: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs?: number
): Promise<Response> => {
  const resolvedTimeout = timeoutMs ?? DEFAULT_TIMEOUT_MS;
  if (!resolvedTimeout || resolvedTimeout <= 0) {
    return fetcher(url, init);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), resolvedTimeout);
  try {
    return await fetcher(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
};

export const requestWithRetry = async (
  url: string,
  init: RequestInit,
  options: HttpRequestOptions = {}
): Promise<Response> => {
  const fetcher = options.fetch ?? fetch;
  const { retries, backoffMs, maxBackoffMs } = resolveRetryOptions(options.retry);
  const attempts = Math.max(0, retries) + 1;

  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetchWithTimeout(
        fetcher,
        url,
        init,
        options.timeoutMs
      );
      if (attempt < attempts - 1 && isRetryableStatus(response.status)) {
        const delay = Math.min(maxBackoffMs, backoffMs * 2 ** attempt);
        await sleep(delay);
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < attempts - 1) {
        const delay = Math.min(maxBackoffMs, backoffMs * 2 ** attempt);
        await sleep(delay);
        continue;
      }
    }
  }

  throw lastError;
};
