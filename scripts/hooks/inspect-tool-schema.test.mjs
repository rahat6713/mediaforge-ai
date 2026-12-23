import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectEvent, inspectRawInput, neutralResponse, renderDiagnostic } from './inspect-tool-schema.mjs';

const event = (tool_input, extra = {}) => ({
  hook_event_name: 'PreToolUse',
  tool_name: 'Bash',
  tool_input,
  ...extra,
});

test('describes object arguments using names and types only', () => {
  const report = inspectEvent(event({ command: 'git status', cwd: '/private/work' }));
  assert.deepEqual(report, {
    eventType: 'PreToolUse',
    envelopeFamily: 'hook-event',
    tool: 'Bash',
    argumentFormat: 'object',
    args: {
      type: 'object',
      properties: [
        { name: 'command', type: 'string' },
        { name: 'cwd', type: 'string' },
      ],
      truncated: false,
    },
  });
  assert.equal(JSON.stringify(report).includes('git status'), false);
  assert.equal(JSON.stringify(report).includes('/private/work'), false);
});

test('bounds nested object inspection', () => {
  const report = inspectEvent(event({ options: { mode: true, deeper: { hidden: 'value' } } }));
  assert.equal(report.args.properties[0].name, 'options');
  assert.equal(report.args.properties[0].properties[0].name, 'mode');
  assert.equal(report.args.properties[0].properties[1].type, 'object');
  assert.equal('properties' in report.args.properties[0].properties[1], false);
});

test('describes arrays by bounded length and member types', () => {
  assert.deepEqual(inspectEvent(event([1, 'secret', false])).args, {
    type: 'array', length: 3, truncated: false, itemTypes: ['boolean', 'number', 'string'],
  });
  const truncated = inspectEvent(event(['a', 'b', 'c', 'd'])).args;
  assert.equal(truncated.truncated, true);
  assert.equal(truncated.length, 3);
});

test('parses serialized JSON structurally without preserving values', () => {
  const serialized = JSON.stringify({ file_path: '/private/secret.env', text: 'TOP_SECRET=xyz' });
  const output = renderDiagnostic(event(serialized));
  assert.match(output, /"serializedJson":true/);
  assert.match(output, /"argumentFormat":"serialized-json-object"/);
  assert.match(output, /"envelopeFamily":"hook-event"/);
  assert.match(output, /"name":"file_path"/);
  assert.match(output, /"name":"text"/);
  assert.doesNotMatch(output, /private|secret\.env|TOP_SECRET|xyz/);
});

test('exposes approved filePath, path and cwd structural names, never values', () => {
  const output = renderDiagnostic(event({
    filePath: '/private/document.txt',
    path: '/private/secret.env',
    cwd: '/home/person/project',
  }));
  for (const field of ['filePath', 'path', 'cwd']) assert.match(output, new RegExp(`"name":"${field}"`));
  assert.doesNotMatch(output, /private|secret\.env|home|person|document\.txt/);
});

test('exposes content structurally but never discloses its value', () => {
  const output = renderDiagnostic(event({ content: 'PRIVATE_SOURCE_OR_SECRET_VALUE' }));
  assert.match(output, /"name":"content","type":"string"/);
  assert.doesNotMatch(output, /PRIVATE_SOURCE_OR_SECRET_VALUE/);
});

test('reports plain strings by type without exposing their contents', () => {
  const report = renderDiagnostic(event('rm -rf /important'));
  assert.match(report, /"type":"string"/);
  assert.doesNotMatch(report, /rm -rf|important/);
});

test('handles missing arguments', () => {
  assert.deepEqual(inspectEvent({ hook_event_name: 'PreToolUse', tool_name: 'view' }), {
    eventType: 'PreToolUse',
    envelopeFamily: 'hook-event',
    tool: 'view',
    argumentFormat: 'missing',
    args: { type: 'missing' },
  });
});

test('summarizes invalid top-level event values safely', () => {
  for (const input of [null, [], 'prompt contains PII']) {
    assert.deepEqual(inspectEvent(input), {
      eventType: 'invalid',
      envelopeFamily: 'unsupported',
      tool: 'unknown',
      argumentFormat: 'unsupported',
      args: { type: 'missing' },
    });
  }
  assert.deepEqual(inspectRawInput('{"private_prompt":"do-not-show"} trailing'), {
    eventType: 'invalid',
    envelopeFamily: 'unsupported',
    tool: 'unknown',
    argumentFormat: 'unsupported',
    args: { type: 'malformed' },
  });
  assert.doesNotMatch(JSON.stringify(inspectRawInput('{"private_prompt":"do-not-show"} trailing')), /private_prompt|do-not-show/);
  assert.deepEqual(inspectRawInput(''), {
    eventType: 'invalid',
    envelopeFamily: 'unsupported',
    tool: 'unknown',
    argumentFormat: 'unsupported',
    args: { type: 'malformed' },
  });
});

test('does not expose deeply nested values', () => {
  const report = renderDiagnostic(event({ a: { b: { c: 'do-not-show' } } }));
  assert.doesNotMatch(report, /do-not-show/);
  assert.doesNotMatch(report, /"name":"c"/);
});

test('redacts sensitive-looking and dynamic property names', () => {
  const report = renderDiagnostic(event({ password: 'pass-value', 'API_TOKEN_abc123': 'token-value', 'x-y': 'other-value', safe_name: 1 }));
  assert.equal((report.match(/\[redacted\]/g) ?? []).length, 4);
  assert.doesNotMatch(report, /safe_name/);
  assert.doesNotMatch(report, /pass-value|token-value|other-value|API_TOKEN_abc123|x-y/);
});

test('redacts values and suspicious tool identifiers', () => {
  const report = renderDiagnostic(event({}, { tool_name: 'shell /home/private' }));
  assert.match(report, /"tool":"other"/);
  assert.doesNotMatch(report, /home|private/);
});

test('truncates oversized property collections and redacts dynamic numeric keys', () => {
  const args = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`field_${i}`, i]));
  const report = inspectEvent(event(args));
  assert.equal(report.args.properties.length, 16);
  assert.equal(report.args.truncated, true);
  assert.equal(report.args.properties[0].name, '[redacted]');
});

test('serialized input exceeding the configured limit is summarized as a string', () => {
  const large = 'A'.repeat(65_536);
  const report = renderDiagnostic(event(large));
  assert.match(report, /"type":"string"/);
  assert.doesNotMatch(report, /A{10}/);
});

test('uses the Copilot VS Code envelope and marks unsupported event names', () => {
  const report = inspectEvent({ hook_event_name: 'PostToolUse', tool_name: 'Edit', tool_input: { changes: [] } });
  assert.equal(report.eventType, 'unsupported');
  assert.equal(report.tool, 'Edit');
});

test('explicit unsupported event metadata wins over tool-like fields', () => {
  const report = inspectEvent({
    hook_event_name: 'PostToolUse',
    toolName: 'bash',
    toolArgs: { command: 'must-not-be-run' },
  });
  assert.equal(report.eventType, 'unsupported');
  assert.equal(report.tool, 'bash');
  assert.doesNotMatch(JSON.stringify(report), /must-not-be-run/);
});

test('recognizes documented and candidate tool identifiers without exposing unknown names', () => {
  const candidates = [
    'run_in_terminal', 'read_file', 'list_dir', 'create_file',
    'replace_string_in_file', 'multi_replace_string_in_file', 'apply_patch',
  ];
  for (const tool_name of candidates) {
    assert.equal(inspectEvent({ hook_event_name: 'PreToolUse', tool_name }).tool, tool_name);
  }
  const unknown = inspectEvent({ hook_event_name: 'PreToolUse', tool_name: 'private_tool_credential_abc' });
  assert.equal(unknown.tool, 'other');
  assert.doesNotMatch(JSON.stringify(unknown), /private_tool_credential_abc/);
});

test('recognizes allowlisted namespaced tools while keeping diagnostics metadata-only', () => {
  const protectedPatch = '*** Begin Patch\n*** Add File: /synthetic/.env\n+TOP_SECRET=synthetic-value\n*** End Patch\n';
  const report = inspectEvent({
    hook_event_name: 'PreToolUse',
    tool_name: 'functions.apply_patch',
    tool_input: { patch: protectedPatch },
  });
  assert.equal(report.tool, 'apply_patch');
  assert.equal(report.argumentFormat, 'object');
  assert.deepEqual(report.args.properties, [{ name: 'patch', type: 'string' }]);
  assert.doesNotMatch(JSON.stringify(report), /synthetic|\.env|TOP_SECRET|synthetic-value/);
  assert.equal(inspectEvent({
    hook_event_name: 'PreToolUse',
    tool_name: 'vendor.functions.apply_patch',
  }).tool, 'other');
});

test('redacts arbitrary dynamic property names by default', () => {
  const output = renderDiagnostic(event({ 'tenant_42_secret': 'SENSITIVE_DYNAMIC_VALUE', filePath: '/tmp/secret.txt' }));
  assert.match(output, /"name":"filePath"/);
  assert.match(output, /"name":"\[redacted\]"/);
  assert.doesNotMatch(output, /tenant_42_secret|SENSITIVE_DYNAMIC_VALUE|tmp\/secret/);
});

test('bounds nested file-edit metadata and keeps values private', () => {
  const output = renderDiagnostic(event({
    edits: [{ filePath: '/private/a.ts', oldString: 'OLD_SECRET', newString: 'NEW_SECRET', metadata: { credential: 'TOKEN_VALUE' } }],
  }));
  assert.match(output, /"name":"edits"/);
  assert.match(output, /"name":"filePath"/);
  assert.doesNotMatch(output, /private|a\.ts|OLD_SECRET|NEW_SECRET|metadata|credential|TOKEN_VALUE/);
});

test('accepts documented camelCase envelope fields without changing permission', () => {
  const report = inspectEvent({ toolName: 'bash', toolArgs: { timeout: 1 } });
  assert.equal(report.eventType, 'preToolUse');
  assert.equal(report.envelopeFamily, 'camel-case');
  assert.equal(report.tool, 'bash');
  assert.equal(report.argumentFormat, 'object');
  assert.deepEqual(neutralResponse(), {});
  assert.equal(Object.hasOwn(neutralResponse(), 'permissionDecision'), false);
});

test('classifies bounded argument and envelope shapes without exposing values', () => {
  const rawPatch = '*** Begin Patch\n*** Add File: /private/.env\n+TOP_SECRET\n*** End Patch\n';
  const cases = [
    [{ command: 'PRIVATE_COMMAND' }, 'object'],
    [JSON.stringify({ filePath: '/private/.env' }), 'serialized-json-object'],
    [JSON.stringify('PRIVATE_STRING'), 'json-encoded-string'],
    ['PRIVATE_NON_JSON_STRING', 'non-json-string'],
    [rawPatch, 'raw-patch'],
    [JSON.stringify(rawPatch), 'json-encoded-patch-string'],
    [[], 'unsupported'],
  ];
  for (const [tool_input, expectedFormat] of cases) {
    const report = inspectEvent(event(tool_input));
    assert.equal(report.argumentFormat, expectedFormat);
    const serialized = JSON.stringify(report);
    assert.doesNotMatch(serialized, /PRIVATE_|TOP_SECRET|private|\.env|COMMAND/);
  }
  assert.equal(inspectEvent({ toolName: 'bash', toolArgs: 'safe' }).envelopeFamily, 'camel-case');
  assert.equal(inspectEvent({ other: true }).envelopeFamily, 'unsupported');
});

test('rejects oversized raw input without exposing its contents', () => {
  const secretLike = 'CREDENTIAL_VALUE'.repeat(5000);
  const report = inspectRawInput(secretLike, 64);
  assert.deepEqual(report, {
    eventType: 'invalid',
    envelopeFamily: 'unsupported',
    tool: 'unknown',
    argumentFormat: 'unsupported',
    args: { type: 'unavailable' },
  });
  assert.doesNotMatch(JSON.stringify(report), /CREDENTIAL_VALUE/);
});

test('does not execute command-like argument values', () => {
  const command = 'touch SHOULD_NOT_EXIST';
  const report = renderDiagnostic(event({ command }));
  assert.match(report, /"name":"command"/);
  assert.doesNotMatch(report, /touch|SHOULD_NOT_EXIST/);
});

test('neutral response is empty and never authorizes or denies a tool', () => {
  assert.deepEqual(neutralResponse(), {});
});
