# AI Evaluation Strategy

## Principles

Evaluation distinguishes planned targets from measured results. Every metric has a calculation, source, sample, and caveat. No benchmark is invented during Phase 0.

## Dataset Categories

- Deterministic requests.
- Ambiguous prompts.
- Multi-step workflows.
- Unsupported operations.
- Malicious instructions and prompt-injection text.
- Hardware limitations and resource exhaustion.
- Provider outages, quotas, and fallback policy.
- Budget and privacy restrictions.
- Plugin/schema failures.
- Local and external provider disagreement.

## Metrics

| Metric | Calculation |
|---|---|
| Intent classification accuracy | Correct expected intent / labeled applicable requests |
| Tool selection accuracy | Correct selected capability set / labeled requests |
| Unsupported tool selection | Unknown/unauthorized tool selections / route decisions |
| Execution plan validity | Plans passing schema/cycle/capability checks / generated plans |
| AI bypass rate | Executions with no AI inference / eligible requests |
| Prompt optimization effectiveness | Human-rated constraint preservation and useful edits / optimization cases |
| Provider latency | Provider response completion minus request start |
| Token consumption | Provider-reported input/output/cached tokens when available |
| Signed provider cost delta | Actual provider-billed cost − estimated provider cost, in the same currency and scope |
| Absolute provider cost error | Absolute value of the signed provider cost delta |
| Relative provider cost error | Absolute error / absolute actual cost × 100; report `not applicable` when actual cost is zero or unavailable |
| Media output validation | Valid output artifacts / generated attempts |
| Human approval rate | Approved plans / plans presented |
| Cache hit rate | Cache hits / eligible cache lookups |
| Retry/failure rate | Recorded retries/failures / jobs or steps |

## Execution and Observability

Evaluation runner results include dataset version, prompt/model/provider version, software commit, hardware profile, policy, timestamps, and redacted inputs. It must support deterministic fixtures and clearly label model-dependent runs.

Keep provider billing data, estimated provider cost, and local resource consumption (CPU time, memory, storage, network) as separate measurements. Missing billing data is `unknown`, never zero; when actual cost is absent, do not compute cost error.

## Targets

Numerical targets are intentionally deferred until repeated baseline measurements exist. Release gates should specify target ranges after baseline results and environment constraints are known.

## Safe Test Data

Use synthetic prompts and licensed media fixtures. Avoid confidential media and real credentials. Malicious test instructions are stored as fixtures, not executed by shells or external tools.
