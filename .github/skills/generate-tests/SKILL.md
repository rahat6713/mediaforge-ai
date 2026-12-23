---
name: generate-tests
description: Generate meaningful automated tests for an explicitly supplied MediaForge component or behavior. Use for test creation, regression coverage, boundary cases, and test scope planning.
argument-hint: "[component, file, feature, or behavior to test]"
user-invocable: true
disable-model-invocation: true
---

# Generate Tests

## Input

Use the text accompanying the `/generate-tests` invocation as the test target. If the target
is ambiguous or the relevant behavior cannot be established safely, ask only for the minimum
clarification needed to choose a focused test scope.

For a test-plan-only request, do not modify files. Return the proposed test levels, cases,
fixtures and prerequisites.

## Inspect testing context

1. Review the relevant source and existing tests.
2. Identify the configured frameworks, scripts and test utilities from repository evidence.
3. Consult the [testing strategy](../../../docs/engineering/TESTING_STRATEGY.md) and
   [development guidelines](../../../docs/engineering/DEVELOPMENT_GUIDELINES.md) selectively.
4. Follow [.github/copilot-instructions.md](../../copilot-instructions.md) and
   [AGENTS.md](../../../AGENTS.md).
5. Review [.github/instructions/documentation.instructions.md](../../instructions/documentation.instructions.md)
   only if test-related documentation will be changed.

Do not assume proposed frameworks are installed. Do not install packages or introduce a
testing framework or infrastructure without authorization.

## Select scope

Choose only appropriate levels: unit, integration, API, component, end-to-end or regression.
Prefer cases derived from requirements and observable behavior, not arbitrary quantity.

Cover relevant scenarios such as:

- happy paths and expected outputs;
- invalid, missing, out-of-range and boundary inputs;
- negative and unauthorized behavior;
- authentication and authorization where applicable;
- error handling and cleanup;
- dependency failures, timeout and retry behavior;
- duplicate requests, concurrency and data consistency;
- asynchronous behavior and cancellation;
- relevant security, privacy, reliability and resource-limit scenarios.

For AI components, include invalid model output, provider unavailability, unauthorized
fallback, cost and privacy enforcement, prompt injection and deterministic mock-provider
behavior where relevant. For media components, include invalid formats, size limits,
processing failures and cleanup where relevant.

Review existing coverage to avoid duplicate tests and lower-value restatements.

## Implement tests

Follow existing conventions with deterministic, isolated and repeatable tests.

- Use focused fixtures and appropriate dependency isolation.
- Do not mock the behavior under test.
- Use meaningful assertions and controlled integration resources.
- Never make real paid API calls or access production resources.
- Do not modify production code merely to make generated tests pass.
- Do not alter application behavior outside the test scope.
- Do not stage, commit, push, deploy or start services unless separately authorized.

If a test reveals a genuine implementation defect, report it separately unless correcting
the defect is explicitly authorized.

## Validate

1. Run relevant existing test commands only when authorized and safe.
2. Distinguish test presence, execution and measured results.
3. Do not claim coverage percentages without measured evidence.
4. Report unresolved infrastructure or missing prerequisites instead of silently adding
   dependencies.
5. Separate static test inspection from executed test results.

## Return

Report:

1. Components or behavior covered.
2. Test scenarios implemented.
3. Files created or modified.
4. Test level and framework used.
5. Execution results.
6. Remaining coverage gaps and limitations.
