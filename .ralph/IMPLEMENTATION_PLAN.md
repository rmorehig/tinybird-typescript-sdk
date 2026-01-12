# Implementation Plan

## Summary
- Repository contains only planning/support files; SDK implementation and package scaffolding are missing.
- Prioritize building the core HTTP client, error model, and configuration first, then add events and endpoint APIs with typed responses.
- Documentation and examples should be added alongside feature modules to satisfy PRD requirements.

## Tasks
### US-001: As a developer, I can send events to Tinybird with an API token and data payload.
- [x] Define Events API request/response models and event payload validation helpers
  - Scope: add types and validation utilities in new `src/events` and `src/types` modules
  - Acceptance: events payload types cover single and batch sends; validation rejects malformed payloads before request
  - Verification: `npm run test`
- [x] Implement events client with single and batch send APIs
  - Scope: create `src/events/client.ts` and wire into main client; include batching behavior and metadata support
  - Acceptance: `client.events.send` and `client.events.sendBatch` call the Events API with auth, returning typed responses
  - Verification: `npm run test`
- [x] Add ingestion-focused documentation and example usage
  - Scope: add quickstart and ingestion examples in `README.md` or `docs/ingestion.md`
  - Acceptance: docs show event send and batch send with token configuration
  - Verification: `npm run lint`

### US-002: As a developer, I can query a published endpoint with query parameters and receive JSON results.
- [x] Implement endpoint request builder and query parameter serialization
  - Scope: add `src/endpoints` module with `endpoint(name)` builder and parameter handling
  - Acceptance: `client.endpoint("name").get(params)` issues GET requests with query strings and returns parsed JSON
  - Verification: `npm run test`
- [x] Support optional POST requests and response format selection
  - Scope: extend endpoint client to accept method selection and format options
  - Acceptance: POST requests are supported when configured; response format is configurable with JSON default
  - Verification: `npm run test`
- [x] Add endpoint querying documentation and examples
  - Scope: add usage examples in `README.md` or `docs/endpoints.md`
  - Acceptance: docs include example queries with params and typed response usage
  - Verification: `npm run lint`

### US-003: As a developer, I can handle errors consistently (network errors, auth errors, API errors).
- [x] Define standardized error classes with metadata
  - Scope: add `src/errors` module with `TinybirdError` and subclasses for network/auth/api/validation
  - Acceptance: errors include HTTP status, request id, and payload when available
  - Verification: `npm run test`
- [x] Integrate error handling into HTTP layer and feature clients
  - Scope: update core request helper to map fetch errors and non-2xx responses to error classes
  - Acceptance: events and endpoints surface consistent error types for failure cases
  - Verification: `npm run test`
- [x] Add error handling documentation and examples
  - Scope: add error handling examples in `README.md` or `docs/errors.md`
  - Acceptance: docs show catching specific error subclasses and accessing metadata
  - Verification: `npm run lint`

### US-004: As a developer, I can configure timeouts, retries, and base URLs.
- [x] Implement core HTTP client configuration and defaults
  - Scope: create `src/http` module handling base URL, timeout, retry policy, and custom fetch injection
  - Acceptance: client initialization accepts config with sensible defaults and applies per-request overrides
  - Verification: `npm run test`
- [x] Confirm base URL defaults and retry behavior against Tinybird docs
  - Scope: document and codify default base URLs for Events and Endpoints APIs; define retry defaults
  - Acceptance: defaults align with documented Tinybird endpoints; open questions resolved in code/docs
  - Verification: `npm run lint`
- [x] Add configuration documentation and examples
  - Scope: update README or `docs/configuration.md` with timeout/retry/base URL examples
  - Acceptance: docs show how to set timeouts, retries, base URLs, and per-request overrides
  - Verification: `npm run lint`
  - Notes: defaults set to `https://api.tinybird.co`, 10s timeout, and no retries; retries apply to 408/429/5xx.

### US-005: As a developer, I can use TypeScript types to ensure payloads and responses are correctly shaped.
- [x] Establish TypeScript-first package scaffolding and build outputs
  - Scope: add `package.json`, `tsconfig.json`, and build scripts to emit `.d.ts`
  - Acceptance: package builds with types emitted and Node.js LTS range declared
  - Verification: `npm run build`
- [x] Add generics for endpoint responses and strong typing for ingestion
  - Scope: update endpoint and events APIs to accept generics and typed payload/response models
  - Acceptance: consumers can specify response types for endpoints; event payload types are enforced
  - Verification: `npm run test`
- [x] Add type-focused documentation and examples
  - Scope: include typed usage snippets in docs with generic endpoint responses
  - Acceptance: docs demonstrate type-safe endpoint querying and ingestion payloads
  - Verification: `npm run lint`

## Notes
- No SDK source code is present in the repository yet; all core modules, tests, and package scaffolding need to be created.
- Open questions in the PRD (base URL defaults, retry defaults, browser support, streaming responses) require decisions before finalizing implementation details.
