# Cost and Privacy Policies

## Execution Policy vs Cost Policy

Execution mode determines whether AI can be used: Traditional, AI, or Smart. Cost policy determines whether metered providers are allowed and what trade-offs are acceptable. Data-sharing/privacy policy independently determines whether external transfer is permitted.

## Cost Policies

| Policy | Behavior |
|---|---|
| Free Only | Default. Only providers with verified zero external charge, local providers, or mocks may execute; chargeable and unknown-price providers are forbidden. Local resource consumption is reported separately and is not assumed to be zero. |
| Cost Optimized | Prefer lower estimated external cost among equivalent capabilities. |
| Fastest | Prefer lower expected latency where policy permits; no silent provider upgrade for Free Only/local-only. |
| High Quality | Prefer best suitable provider based on policy and resource/capability data. |
| Manual Provider Selection | Require an explicit provider/model choice and approval. |

## Data-Sharing Policies

- **External permitted:** explicitly selected provider may receive only the approved prompt/media metadata or content after a separate, pre-transmission consent gate. Cost-free external services still require data-sharing authorization.
- **Local-only:** no user content may be sent externally, including free quotas or model APIs.
- **External content scope:** approval should identify prompt text, uploaded media, and generated reference assets separately.

## Cost Dimensions

Track separately:

- External API charge estimate and recorded provider billing data.
- Local compute consumption (CPU time, memory, model load time).
- Storage consumption (source, intermediate, and generated assets).
- Network transfer (provider, object storage, downloads).
- AI token usage (input/output, provider/model, cache or non-cache if reported).
- Retry and regeneration usage.

Local execution is not zero-cost infrastructure. It consumes host compute, power, memory, disk, and possibly external network for models/updates.

## Estimates and Approval

Pre-execution estimates must state uncertainty and provider pricing source/version. The system must not invent pricing. External inference consent records provider identity, purpose, exact data categories, estimated cost or explicit unknown status, retry/fallback permissions, scope and expiration. Consent is invalidated when the provider, transmitted data scope, relevant parameters, policy, budget or plan version changes. Execution-plan approval remains a separate gate before queued, expensive or destructive work. Approval includes whether retries and fallback providers are allowed. Free Only fails closed for unknown pricing; no silent switch to paid providers.

## Fallback

Unavailable local models can trigger clarification or a compatible local alternative. Provider calls use timeouts, bounded retries with exponential backoff and jitter, and a circuit breaker for repeated provider failures. Each attempt rechecks policy and budget; retries and fallbacks share a workflow-level cost ceiling. Exhausted quotas produce a retry schedule or explicit manual choice. External fallback requires valid consent for that provider and data scope plus compatible cost/privacy rules. Deterministic alternatives are preferred to paid reasoning.

## Cache Strategy

Exact and semantic caching are deferred unless evaluation demonstrates value. Before implementation, define cache identity over tenant/user, project scope, prompt/template/version, normalized parameters, model/provider, data classification and policy version; do not share private results across users/projects by default. Reauthorize the caller and recheck current consent, privacy, cost and provider policy on every hit. Define TTL, revocation/deletion, model/version invalidation, and no-cache data classes. Cache keys and telemetry must not expose raw private prompts. A cache hit cannot bypass model/provider consent or current policy.

## Resource Estimation

Estimates include plugin CPU/memory/disk, model size/load, concurrency, upload size, output duration/size, and queue wait. They are advisory until measured. Hardware-aware routing should degrade or clarify rather than queue a likely resource-exhausting job.
