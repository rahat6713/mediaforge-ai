# Observability

## API health

Probe `/health/live` for the process and `/health/ready` for authenticated PostgreSQL and Redis connectivity. Both send `no-store`. A retryable 503 reports only `up` or `down` per dependency in error details. During termination both are marked unavailable. See the [response examples](../../README.md#development-tooling).

The health service logs the first failure and subsequent recovery for each dependency. Repeated failures still generate normal HTTP completion logs at error level. Match `X-Request-ID` to the request log. Cleanup failures identify the dependency. Configuration diagnostics name fields only.

For persistent failures, check `corepack pnpm infra:ps` and `corepack pnpm infra:check`, then verify host port mappings and credential file access locally. PostgreSQL acquisition and execution have separate timeouts. Redis has no offline queue or command replay. Probes retry failed connections on demand after a delay starting at 100 ms and doubling up to 2 seconds. A timed-out check cannot queue more work behind a pending operation. A successful round is never cached.

## Demonstration worker

Watch `mediaforge-worker` for startup, readiness, active and completed jobs, stalled jobs and shutdown. Match the `mediaforge-producer` submission by job ID. A duplicate submission may have no new processing log. Failures distinguish `retrying`, `permanent` and `exhausted`. Inspect attempt and duration fields without logging job data, driver diagnostics or credentials. The worker limits generic error warnings to one per 30 seconds. API readiness does not test worker availability.

## Metrics

Plan collection for API latency, workflow completion time, queue depth, worker utilization, retry and failure rate, provider latency, token consumption, estimated API cost, AI bypass rate, intent/tool/plan validity, prompt optimization behavior, resource usage, cache hit rate, media validation, and approval rate.

Each metric should have definition, numerator/denominator, label cardinality policy, aggregation, and source. Unknown values remain unknown rather than zero.

## OpenTelemetry

Use correlation IDs from API request through queue job and worker step. Trace workflow and provider calls but redact prompt/media values and credentials. Optional Prometheus/Grafana may visualize queue/worker/provider health after stable metric names exist.

## Logs

Use structured JSON for service logs. Categorize validation, authorization, policy, provider, timeout, retry, and cleanup outcomes. Never log raw secrets, private prompts, confidential media, or complete provider payloads.

## AI Metrics

Measurement fields include dataset/run ID, model/provider/version, policy, hardware profile, token count, latency, cost estimate/source, human approval, and result validity. Planned targets are not reported as measured results.
