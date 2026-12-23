import { stdin, stderr, stdout } from 'node:process';
import { fileURLToPath } from 'node:url';
import { identifyTool } from './security-guard.mjs';

const MAX_INPUT_BYTES = 64 * 1024;
const MAX_DEPTH = 2;
const MAX_PROPERTIES = 16;
const MAX_ARRAY_ITEMS = 3;
const MAX_IDENTIFIER_LENGTH = 48;
const STRUCTURAL_PROPERTY_NAMES = new Set([
  'command', 'input', 'arguments', 'args', 'cwd', 'workingDirectory',
  'file', 'files', 'filePath', 'file_path', 'path', 'paths', 'directory',
  'target', 'targetPath', 'sourcePath', 'destinationPath', 'uri', 'content',
  'text', 'oldString', 'newString', 'old_string', 'new_string', 'edits',
  'replacements', 'replacement', 'patch', 'timeout', 'timeoutMs', 'isBackground',
  'options', 'mode', 'encoding', 'overwrite', 'operation', 'startLine',
  'endLine', 'line', 'range', 'insert', 'delete', 'replace',
]);
const TOOL_IDENTIFIERS = new Set([
  // Documented Copilot tool identifiers.
  'bash', 'powershell', 'view', 'create', 'edit', 'grep', 'glob', 'task',
  'Bash', 'Read', 'Write', 'Edit', 'Grep', 'Glob', 'WebFetch', 'Agent',
  // Candidate identifiers from the local development tool environment; not verified Copilot runtime names.
  'run_in_terminal', 'read_file', 'list_dir', 'create_file',
  'replace_string_in_file', 'multi_replace_string_in_file', 'apply_patch',
]);

function safeIdentifier(value) {
  if (
    typeof value !== 'string' ||
    value.length > MAX_IDENTIFIER_LENGTH ||
    !STRUCTURAL_PROPERTY_NAMES.has(value)
  ) {
    return '[redacted]';
  }
  return value;
}

function kindOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'object') return 'object';
  return typeof value;
}

function describe(value, depth = 0) {
  const kind = kindOf(value);
  if (kind === 'array') {
    const items = value.slice(0, MAX_ARRAY_ITEMS);
    const itemTypes = [...new Set(items.map((item) => kindOf(item)))].sort();
    const itemShape = depth < MAX_DEPTH && items.some((item) => item !== null && typeof item === 'object' && !Array.isArray(item))
      ? describe(items.find((item) => item !== null && typeof item === 'object' && !Array.isArray(item)), depth)
      : undefined;
    return {
      type: kind,
      length: Math.min(value.length, MAX_ARRAY_ITEMS),
      truncated: value.length > MAX_ARRAY_ITEMS,
      itemTypes,
      ...(itemShape ? { itemShape } : {}),
    };
  }
  if (kind !== 'object' || depth >= MAX_DEPTH) return { type: kind };

  const entries = Object.entries(value).slice(0, MAX_PROPERTIES);
  return {
    type: kind,
    properties: entries.map(([name, child]) => ({
      name: safeIdentifier(name),
      ...describe(child, depth + 1),
    })),
    truncated: Object.keys(value).length > MAX_PROPERTIES,
  };
}

function parseSerialized(value) {
  if (typeof value !== 'string' || value.length > MAX_INPUT_BYTES) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function isRawPatchFormat(value) {
  if (typeof value !== 'string' || Buffer.byteLength(value, 'utf8') > MAX_INPUT_BYTES) return false;
  const lines = value.split(/\r?\n/);
  let finalLine = lines.length - 1;
  while (finalLine > 0 && !lines[finalLine].trim()) finalLine -= 1;
  return lines[0] === '*** Begin Patch' &&
    lines[finalLine] === '*** End Patch' &&
    lines.some((line) => /^\*\*\* (?:Add|Update|Delete) File:\s*\S/.test(line));
}

function argumentFormat(value, present) {
  if (!present) return 'missing';
  if (typeof value !== 'string') {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? 'object'
      : 'unsupported';
  }
  if (Buffer.byteLength(value, 'utf8') > MAX_INPUT_BYTES) return 'unsupported';
  if (isRawPatchFormat(value)) return 'raw-patch';
  try {
    const parsed = JSON.parse(value);
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return 'serialized-json-object';
    }
    if (typeof parsed === 'string') {
      return isRawPatchFormat(parsed) ? 'json-encoded-patch-string' : 'json-encoded-string';
    }
    return 'unsupported';
  } catch {
    return 'non-json-string';
  }
}

/** Produce bounded, metadata-only output from Copilot's documented hook envelope. */
export function inspectEvent(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) {
    return {
      eventType: 'invalid',
      envelopeFamily: 'unsupported',
      tool: 'unknown',
      argumentFormat: 'unsupported',
      args: { type: 'missing' },
    };
  }

  const eventName = event.hook_event_name;
  const hasCamelCaseToolFields = Object.hasOwn(event, 'toolName') || Object.hasOwn(event, 'toolArgs');
  const hasHookFields = Object.hasOwn(event, 'hook_event_name');
  const envelopeFamily = hasHookFields ? 'hook-event' : hasCamelCaseToolFields ? 'camel-case' : 'unsupported';
  const eventType = typeof eventName === 'string'
    ? eventName === 'PreToolUse' ? 'PreToolUse' : 'unsupported'
    : hasCamelCaseToolFields ? 'preToolUse' : 'unsupported';
  const toolName = typeof event.tool_name === 'string'
    ? event.tool_name
    : typeof event.toolName === 'string'
      ? event.toolName
      : '';
  const normalizedTool = identifyTool(toolName);
  const tool = TOOL_IDENTIFIERS.has(toolName)
    ? toolName
    : toolName.startsWith('functions.') && normalizedTool !== 'unknown'
      ? normalizedTool
      : 'other';
  const hasArgs = Object.hasOwn(event, 'tool_input') || Object.hasOwn(event, 'toolArgs');
  const rawArgs = Object.hasOwn(event, 'tool_input') ? event.tool_input : event.toolArgs;
  let args = rawArgs;
  let serialized = false;
  if (typeof args === 'string') {
    const parsed = parseSerialized(args);
    if (parsed !== null) {
      args = parsed;
      serialized = true;
    }
  }

  return {
    eventType,
    envelopeFamily,
    tool,
    argumentFormat: argumentFormat(rawArgs, hasArgs),
    args: hasArgs ? { ...describe(args), ...(serialized ? { serializedJson: true } : {}) } : { type: 'missing' },
  };
}

/** The documented neutral preToolUse response; it does not decide permissions. */
export function neutralResponse() {
  return {};
}

export function renderDiagnostic(event) {
  return JSON.stringify(inspectEvent(event));
}

export function inspectRawInput(input, maxBytes = MAX_INPUT_BYTES) {
  if (typeof input !== 'string' || Buffer.byteLength(input, 'utf8') > maxBytes) {
    return {
      eventType: 'invalid',
      envelopeFamily: 'unsupported',
      tool: 'unknown',
      argumentFormat: 'unsupported',
      args: { type: 'unavailable' },
    };
  }
  try {
    return inspectEvent(JSON.parse(input));
  } catch {
    return {
      eventType: 'invalid',
      envelopeFamily: 'unsupported',
      tool: 'unknown',
      argumentFormat: 'unsupported',
      args: { type: 'malformed' },
    };
  }
}

async function readBoundedInput(stream, maxBytes) {
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > maxBytes) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function main() {
  try {
    const input = await readBoundedInput(stdin, MAX_INPUT_BYTES);
    const diagnostic = input === null
      ? { eventType: 'invalid', tool: 'unknown', args: { type: 'unavailable' } }
      : inspectRawInput(input);
    stderr.write(`${JSON.stringify(diagnostic)}\n`);
  } catch {
    // Diagnostics are best-effort; do not turn failures into a permission decision.
  }
  stdout.write(`${JSON.stringify(neutralResponse())}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
