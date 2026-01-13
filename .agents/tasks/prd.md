# Product Requirements Document (PRD)

## Overview
Build a TypeScript SDK for Tinybird that focuses on two core capabilities:
1) Event ingestion via the Tinybird Events API.
2) Data retrieval via published Tinybird endpoints.

The SDK should be ergonomic for modern TypeScript/Node.js users, provide strong typing, and make common tasks simple while allowing advanced configuration for production use.

## Goals
- Provide a stable, well-typed TypeScript SDK for Tinybird ingestion and endpoint querying.
- Support the Events API for sending events with minimal setup.
- Support endpoint requests with query parameters and auth.
- Offer sensible defaults and clear error handling.
- Ship with documentation and examples that mirror typical Tinybird workflows.

## Non-Goals
- Implementing CLI tooling.
- Supporting ingestion via other Tinybird APIs outside Events API.
- Managing Tinybird resources (pipes, datasources, tokens) beyond basic auth usage.
- Browser-focused SDK (unless explicitly confirmed later).

## Target Users
- Backend developers using Node.js and TypeScript.
- Teams integrating Tinybird for analytics or real-time data products.
- SDK consumers who need reliable ingestion and querying with minimal boilerplate.

## References
- Events API: https://www.tinybird.co/docs/forward/get-data-in/events-api
- Endpoints API: https://www.tinybird.co/docs/forward/work-with-data/publish-data/endpoints

## Routing Policy
- Commit URLs are invalid.
- Unknown GitHub subpaths canonicalize to repo root.

## User Stories
### [x] US-001: As a developer, I can send events to Tinybird with an API token and data payload.
### [x] US-002: As a developer, I can query a published endpoint with query parameters and receive JSON results.
### [x] US-003: As a developer, I can handle errors consistently (network errors, auth errors, API errors).
### [x] US-004: As a developer, I can configure timeouts, retries, and base URLs.
### [x] US-005: As a developer, I can use TypeScript types to ensure payloads and responses are correctly shaped.
- [x] SDK builds with emitted type declarations and declares a Node.js LTS range.
- [x] Endpoint and ingestion APIs expose generics for typed payloads and responses.
- [x] Documentation includes type-safe ingestion and endpoint query examples.

## Functional Requirements

### 1) Authentication
- Support Tinybird API tokens for both ingestion and endpoint requests.
- Token configured at client initialization with override per-request.

### 2) Events Ingestion
- Provide an API to send one or multiple events to the Events API.
- Support JSON event payloads and optional metadata if supported by API.
- Allow batching when sending multiple events.
- Provide options for retries/backoff on transient failures.
- Return a typed response that includes success/error details.

### 3) Endpoint Requests
- Provide an API to call a published endpoint with query parameters.
- Support GET requests with query strings and optional POST if supported.
- Return typed response data and metadata (if provided by Tinybird).
- Allow specifying response format (JSON by default, others optional if supported).

### 4) Configuration
- Base URL configurable (default to Tinybird cloud API base URL).
- Timeout configurable.
- Retry policy configurable.
- Optional logging hook or instrumentation interface.

### 5) Errors & Observability
- Standardized error types for:
  - Network errors
  - Authentication errors
  - API errors (non-2xx)
  - Validation errors (client-side)
- Include HTTP status, request id, and error payload when available.

### 6) TypeScript Experience
- Ship with `.d.ts` types (written in TS).
- Strong typing for request and response payloads.
- Generics for endpoint response typing.

### 7) Documentation & Examples
- Quickstart for ingestion and endpoint querying.
- Configuration examples (timeouts, retries, custom base URL).
- Error handling example.

## Non-Functional Requirements
- Node.js LTS compatibility (define version range in package metadata).
- Minimal dependencies (prefer native fetch or lightweight HTTP client).
- Bundle size reasonable for server usage.
- Clear versioning and changelog expectations.

## API Design (Proposed)

### Client Initialization
- `new TinybirdClient({ token, baseUrl, timeout, retry, fetch })`

### Events
- `client.events.send({ event: "...", data: {...} })`
- `client.events.sendBatch([{ event: "...", data: {...} }])`

### Endpoints
- `client.endpoint("my_endpoint").get({ param1: "value" })`
- `client.endpoint("my_endpoint").get<TResponse>({ param1: "value" })`

### Errors
- `TinybirdError` with subclasses for network/auth/api/validation

## Success Metrics
- SDK can ingest events and query endpoints in fewer than 10 lines of user code.
- 90%+ of use cases covered by documented examples.
- First request success rate in sample projects > 99%.

## Open Questions
- Exact base URL defaults for ingestion vs endpoints (same host or distinct?).
- Should the SDK support browser usage (fetch polyfills, CORS)?
- Do we need to support streaming or NDJSON responses for endpoints?
- Should retries be enabled by default or opt-in?

## Milestones (Proposed)
1) Design API surface and types.
2) Implement core HTTP client, auth, and error handling.
3) Implement events ingestion.
4) Implement endpoint querying.
5) Write documentation and examples.
6) Publish package and announce.
