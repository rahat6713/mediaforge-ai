# Plugin Architecture

## Trust Model

MVP plugins are trusted, explicitly registered internal implementations. The platform does not execute unrestricted dynamically downloaded code or arbitrary AI-generated commands.

## Plugin Contract

A plugin definition conceptually includes:

```text
id: string
version: string
description: string
category: enum
operations: [{ name, inputSchemaRef, outputSchemaRef }]
supportedFileTypes: string[]
aiRequirements: { required, providerCapabilities }
gpuRequired: boolean
estimatedResources: { cpu, memoryMB, diskMB, duration }
costClass: free-local | metered-api | uncertain
requiredPermissions: string[]
timeoutMs: number
retryPolicy: { strategy, maxAttempts }
healthStatus: enum
```

Input and output schemas are JSON Schema or equivalent Zod/Pydantic definitions. Runtime implementations do not receive raw shell command templates.

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Registered
  Registered --> Discovered: registry discovery
  Discovered --> Configured: configuration validated
  Configured --> Validated: input and capability check
  Validated --> Executing: approved execution
  Executing --> Verifying: output produced
  Verifying --> Completed: result validated
  Executing --> Failed: timeout or error
  Verifying --> Failed: invalid result
  Failed --> Cleanup
  Completed --> Cleanup
  Cleanup --> [*]
```

## Stages

1. **Registration:** implementation and metadata enter the trusted registry.
2. **Discovery:** capabilities are indexed and filtered by permissions/resources.
3. **Configuration:** provider, hardware, timeout, and cost settings are validated.
4. **Validation:** inputs and assets are checked against operation schemas.
5. **Execution:** a worker invokes a typed plugin method through a controlled adapter.
6. **Verification:** output file, metadata, duration, and expected schema are checked.
7. **Failure handling:** retry or recovery is selected without violating idempotency.
8. **Cleanup:** temporary files and model resources are released according to policy.

## SDK Boundaries

The SDK should expose typed capability interfaces, storage access, logging, cancellation, progress reporting, and resource-aware configuration. It should not expose arbitrary process execution or credentials.

## Health and Discovery

Health records include available, degraded, unavailable, and unknown states. Detection must distinguish missing binaries/models, insufficient resources, exhausted quotas, and unsupported formats. Unknown metrics must not appear as successful zero usage.

## Permission Model

Plugins declare read/write asset scopes and provider/network requirements. Authorization verifies project ownership/workspace membership and policy permission before execution.

## Evolution

Marketplace packages and signed plugins may be evaluated later. Dynamic code loading, cross-plugin secrets, and public third-party execution are explicitly out of scope for the MVP.
