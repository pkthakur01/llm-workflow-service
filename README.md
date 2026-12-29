# LLM Workflow Service

An AI-assisted PSStack portfolio experiment demonstrating typed, validated LLM orchestration for support ticket triage. No customer data or real ticketing integration.

```mermaid
flowchart LR
  A[Ticket] --> B[Input validation]
  B --> C{Provider configured?}
  C -->|Yes| D[LLM classification]
  C -->|No| E[Local rules]
  D --> F[Output validation]
  E --> G[Human review]
  F --> G
```

## Run locally

Node.js 24+, no third-party runtime dependencies. Native TypeScript execution.

```bash
npm test
npm start
curl -X POST http://localhost:8080/v1/triage -H "Content-Type: application/json" -d '{"subject":"Payment failure","description":"Invoice could not be paid"}'
```

Set OPENAI_API_KEY and OPENAI_MODEL environment variables to enable the real LLM path (requires a model supporting JSON output). If absent, the response explicitly reports rules mode. A configured provider failure returns HTTP 502 rather than hiding the problem. The service sends the ticket to the configured OpenAI service in LLM mode.

## Engineering notes

- Narrow enums and runtime validation constrain model output; typed source does not replace runtime checks.
- A deadline bounds provider latency; all decisions require human review. No external action is executed.
- Tests exercise validation, rules, mocked provider success/failure and an HTTP endpoint.
- No API key is committed. Live provider calls are not tested offline.
- This is a local prototype: no auth, tenant segregation, durable queue, rate limiting or production monitoring. Native TS runs without static type checking; add tsc and stricter checks for a production build.
