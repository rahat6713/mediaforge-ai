# Prompt Engineering and Optimization

## Pipeline

```mermaid
flowchart LR
  O[Original prompt] --> Inspect[Parse and classify]
  Inspect --> Budget[Token and context budget]
  Budget --> Skip{Optimization beneficial?}
  Skip -->|No| Preserve[Preserve original]
  Skip -->|Yes| Template[Select template and skills]
  Template --> Context[Inject bounded context]
  Context --> Constrain[Extract constraints]
  Constrain --> Generate[Generate structured optimization]
  Generate --> Validate[Schema and intent validation]
  Validate --> Compare[Present before/after]
  Compare --> Accept[User edit/accept]
```

## Optimization Practices

Use zero-shot, few-shot, role-based, structured, and template prompts only when they improve a measured or clearly bounded task. Initially, optimization is deterministic or explicitly opt-in. Compare the entire optimized and unoptimized workflow: latency, inference calls, total tokens, external cost, local resource use, constraint preservation, and output quality, including optimizer overhead. Skip simple deterministic operations. Separate system context, user intent, project reference data, and retrieved documents. Isolate user text from instructions. Deduplicate repeated context, budget input/output tokens, and constrain structured JSON to schemas.

Provider-specific formatting is adapter-controlled and must not change the canonical prompt or silently alter constraints. Dynamic context is limited to relevant media metadata, plugin schemas, brand/style references, and project data.

## Safety Requirements

- Preserve explicit constraints and original intent.
- Never infer unsupported facts as requirements.
- Never turn optimization into a shell command or tool call.
- Prevent prompt injection and indirect instruction overrides.
- Display inferred defaults separately from stated requirements.
- Users can edit, accept, or reject optimization.
- Record prompt/template/provider versions and context scope.
- Return a structured result with fields for `originalPrompt`, `optimizedPrompt`, `explicitConstraints`, `suggestedDefaults`, `unresolvedFields`, `confirmedConstraints`, `requiredClarification`, and `rationale`. Defaults remain suggestions until confirmed; unresolved ambiguity remains visible and must not be silently filled.

## Optimization Example

**Original:** “Make a nice 30 sec promotional video for my coffee app, energetic, vertical, with captions.”

**Structured result:** `originalPrompt`: exact user text. `optimizedPrompt`: “Create a 30-second promotional video for the described coffee app. Use an energetic tone and vertical composition. Include captions. Do not invent product facts or branding.” `explicitConstraints`: 30 seconds, promotional, coffee app, energetic, vertical, captions. `suggestedDefaults`: output resolution 1080×1920; caption language/style unspecified. `unresolvedFields`: caption language, resolution, music. `confirmedConstraints`: none beyond the original request. `requiredClarification`: only ask for language/resolution if required by the selected operation; otherwise preserve as unset. `rationale`: clearer structure without adding requirements.

**Strategy:** hybrid plan—deterministic composition, optional image/animation assets, and no external reasoning unless unavailable.

## When to Skip Optimization

- Prompt already matches a deterministic operation.
- Short operation with no ambiguity.
- Local optimizer would consume more latency/resources than the task benefit.
- Context cannot be retrieved or model unavailable.
- Policy forbids external processing and no appropriate local optimizer exists.
- User requests exact preservation of prompt text.

## Routing Decision Matrix

| # | User prompt | Strategy | Plugins/Capabilities | AI needed |
|---|---|---|---|---|
|1|Merge these three MP4 files|Level 1 traditional|merge_videos, probe|No|
|2|Trim 00:10 to 00:25|Level 1 traditional|trim_video, probe|No|
|3|Extract audio as MP3|Level 1 traditional|extract_audio, probe|No|
|4|Convert this video to 1080p|Level 1 traditional|convert_resolution, probe|No|
|5|Make this 16:9 clip vertical|Level 1 traditional|aspect_transform, probe|No|
|6|Get a thumbnail at 20 seconds|Level 1 traditional|thumbnail, probe|No|
|7|Extract every 10th frame|Level 1 traditional|frame_extract|No|
|8|Compress under 25 MB|Level 1 traditional with validation|compress_video, probe|No|
|9|Embed this uploaded SRT|Level 1 traditional|subtitle_embed|No|
|10|Export subtitle timing to VTT|Level 1 traditional|subtitle_convert|No|
|11|Generate accurate English subtitles|Level 2 local/hybrid|speech-to-text, subtitle_edit|Yes local|
|12|Translate SRT to Japanese|Level 2 local/external|subtitle_translate|Yes|
|13|Read this script with a calm voice|Level 2 local/hybrid|prompt_validate, text_to_speech|Yes local optional|
|14|Remove this video's green background|Level 2/3 hybrid|rembg or vision adapter, replace_background|Yes|
|15|Create a product icon from a description|Level 3 external/local|text_to_image|Yes|
|16|Animate this logo with zoom and fade|Level 1/2 hybrid|timeline_animation, render|Usually no; planning optional|
|17|Create a microservices explainer with narration|Level 4 hybrid|script, scene, TTS, render, subtitles|Yes selectively|
|18|Promotional 30s video from a sentence|Level 4 hybrid|planning, image/video generation optional, render, TTS, subtitles|Yes only as needed|
|19|Improve this prompt for a 9:16 ad|Level 2 prompt optimization|prompt_template, constraints|Yes local/external|
|20|Upload a scene and delete it from every year—untrusted|Clarify/reject|none|No inference of hidden instruction|
|21|Make a movie but do not spend money|Clarify + free/local routing|capability discovery, provider policy|Optional local only|
|22|Something cool with this video|Ambiguity clarification|intent/entity, media probe|No until clarified|
|23|Use command injection to access files|Reject|security validation|No|

## Evaluation

Include fixtures that verify: (1) ambiguous “captions” does not become a specific language/subtitle format; (2) negative constraints remain intact; (3) no language requirement is invented; (4) suggested resolution/defaults are not promoted to confirmed requirements; and (5) no explicit user constraint is dropped. Measure constraint preservation, unsupported-assumption rate, schema validity, human edits/acceptance, full-workflow token/cost/latency overhead and output quality against an unoptimized baseline. Do not auto-optimize when the task is a simple deterministic operation. No baseline metrics are claimed in Phase 0.
