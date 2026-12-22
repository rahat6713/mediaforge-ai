# MCP Integration

## Boundary

Model Context Protocol (MCP) is an optional future integration protocol for approved AI clients. It does not replace internal REST APIs, plugin contracts, storage services, or RAG.

## Proposed Tools

- `merge_videos`
- `trim_video`
- `compress_video`
- `extract_audio`
- `generate_voiceover`
- `generate_subtitles`
- `generate_image`
- `create_animation`
- `create_workflow`
- `get_job_status`
- `cancel_job`
- `list_available_tools`

## MCP Interaction

```mermaid
sequenceDiagram
  participant Client as MCP Client
  participant Server as MCP Server
  participant API
  participant Auth
  participant Queue

  Client->>Server: Discover approved tools
  Server->>Auth: Authenticate and scope
  Auth-->>Server: User/workspace permissions
  Server->>API: Submit validated tool request
  API->>API: Validate assets, policy, cost, schema
  API-->>Server: Approval required or job ID
  Client->>Server: User approval
  Server->>Queue: Submit idempotent job
  Queue-->>API: Progress/result
  Server-->>Client: Structured status/result
```

## Security and Authorization

The MCP server requires authentication and permission scopes, such as media read/write, workflow execute, provider external use, and administration. Asset IDs are resolved within the caller’s project/workspace and cannot expose storage paths.

Tool input/output schemas are stricter than free-form text. AI clients cannot execute arbitrary shell commands or unknown tools. Human approval is required for external data transfer and destructive/cost-bearing operations.

## Long-Running Jobs

MCP tools submit durable jobs and return job IDs. Status/cancel tools query execution state. SSE is internal UI transport; MCP clients use protocol-appropriate polling or supported notification mechanisms. Results include artifact IDs, not raw confidential paths.

## Errors

Return stable categories for validation, authorization, unavailable capability, insufficient resources, provider quota, cancellation, timeout, and internal failure. Avoid exposing secrets or private prompts. Include retryability and a sanitized diagnostic code.

## Scope Constraints

MCP is a compatibility surface after the core APIs are stable. It is not needed for MVP web use and should not become a second source of truth for workflow or plugin state.
