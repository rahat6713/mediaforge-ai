import { stdin, stdout } from 'node:process';
import {
  MAX_INPUT_BYTES, evaluateSensitivePath, formatRuntimeResponse, generatePolicyDecision,
  normalizeEvent, readBoundedInput,
} from './security-guard.mjs';

const modes = new Set(['default', 'acceptEdits', 'plan', 'dontAsk', 'bypassPermissions']);
const requiredStrings = ['cwd', 'model', 'session_id', 'tool_name', 'tool_use_id', 'turn_id'];
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim() !== '' && !value.includes('\0');

function deny(reason) {
  // The guard's nested output contract matches Codex PreToolUse, unlike its Copilot CLI.
  return formatRuntimeResponse({ action: 'deny', reason }, 'legacy');
}

function evaluate(event) {
  if (!isObject(event) || event.hook_event_name !== 'PreToolUse' ||
      !requiredStrings.every((key) => isText(event[key])) ||
      !modes.has(event.permission_mode) || !Object.hasOwn(event, 'tool_input') ||
      !(event.transcript_path === null || typeof event.transcript_path === 'string')) {
    return deny('Invalid Codex PreToolUse event.');
  }

  const input = event.tool_input;
  let toolName;
  let toolInput;
  switch (event.tool_name) {
    case 'Bash':
    case 'exec_command': {
      const key = event.tool_name === 'Bash' ? 'command' : 'cmd';
      if (!isObject(input) || !isText(input[key]) ||
          Object.hasOwn(input, key === 'cmd' ? 'command' : 'cmd')) {
        return deny('Invalid Codex shell input.');
      }
      toolName = 'run_in_terminal';
      toolInput = { command: input[key] };
      break;
    }
      case 'apply_patch': {
      let patch;

      if (isText(input)) {
        patch = input;
      } else if (isObject(input)) {
        const hasCommand = Object.hasOwn(input, 'command');
        const hasPatch = Object.hasOwn(input, 'patch');

        const allowedKeys = new Set([
          'command',
          'patch',
          'cwd',
          'workdir',
        ]);

        const hasUnexpectedKeys = Object.keys(input).some(
          (key) => !allowedKeys.has(key)
        );

        if (hasCommand === hasPatch || hasUnexpectedKeys) {
          return deny('Invalid Codex patch input.');
        }

        patch = hasCommand ? input.command : input.patch;

        if (!isText(patch)) {
          return deny('Invalid Codex patch input.');
        }
      } else {
        return deny('Invalid Codex patch input.');
      }

      toolName = 'apply_patch';
      toolInput = { patch };
      break;
    }
    default:
      // The registration filters unrelated tools. Never treat a matcher mismatch as evaluated.
      return deny('Unsupported tool received by the MediaForge hook.');
  }

  // Check directory context lexically without reading any target, including remote targets.
  for (const dir of [event.cwd, input.workdir, input.cwd]) {
    if (dir === undefined) continue;
    const path = evaluateSensitivePath(dir);
    if (path.sensitive || path.reason === 'invalid-path') return deny('Restricted working directory.');
  }
  const decision = generatePolicyDecision(normalizeEvent({
    hook_event_name: 'PreToolUse', tool_name: toolName, tool_input: toolInput,
  }));
  if (decision.action === 'neutral') return {};
  if (decision.action === 'deny') return deny(decision.reason);
  // This Codex build rejects PreToolUse ask. Do not substitute a permission grant.
  if (decision.action === 'ask') return deny('Owner approval required. This hook cannot request it.');
  return deny('Unrecognized MediaForge security decision.');
}

export async function handleCodexInput(stream) {
  try {
    const raw = await readBoundedInput(stream, MAX_INPUT_BYTES);
    if (raw === null) return deny('Codex hook input exceeded the size limit.');
    return evaluate(JSON.parse(raw));
  } catch {
    return deny('MediaForge could not evaluate the hook input.');
  }
}

if (import.meta.main) {
  stdout.write(JSON.stringify(await handleCodexInput(stdin)) + '\n');
}
