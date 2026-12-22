# Observability

## Metrics

Plan collection for API latency, workflow completion time, queue depth, worker utilization, retry and failure rate, provider latency, token consumption, estimated API cost, AI bypass rate, intent/tool/plan validity, prompt optimization behavior, resource usage, cache hit rate, media validation, and approval rate.

Each metric should have definition, numerator/denominator, label cardinality policy, aggregation, and source. Unknown values remain unknown rather than zero.

## OpenTelemetry

Use correlation IDs from API request through queue job and worker step. Trace workflow and provider calls but redact prompt/media values and credentials. Optional Prometheus/Grafana may visualize queue/worker/provider health after stable metric names exist.

## Logs

Use structured JSON for service logs. Categorize validation, authorization, policy, provider, timeout, retry, and cleanup outcomes. Never log raw secrets, private prompts, confidential media, or complete provider payloads.

## AI Metrics

Measurement fields include dataset/run ID, model/provider/version, policy, hardware profile, token count, latency, cost estimate/source, human approval, and result validity. Planned targets are not reported as measured results.
