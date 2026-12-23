import { stdin, stdout } from 'node:process';
import { fileURLToPath } from 'node:url';

export const MAX_INPUT_BYTES = 64 * 1024;

const FILE_TOOLS = new Set([
  'read_file', 'create_file', 'insert_edit_into_file',
  'replace_string_in_file', 'multi_replace_string_in_file', 'apply_patch',
]);
const FILE_ALIASES = new Map([
  ['view', 'read_file'], ['Read', 'read_file'],
  ['create', 'create_file'], ['Write', 'create_file'],
  ['edit', 'insert_edit_into_file'], ['Edit', 'insert_edit_into_file'],
  ['replace_string_in_file', 'replace_string_in_file'],
  ['multi_replace_string_in_file', 'multi_replace_string_in_file'],
  ['apply_patch', 'apply_patch'],
]);
const TERMINAL_ALIASES = new Map([
  ['bash', 'run_in_terminal'], ['Bash', 'run_in_terminal'],
  ['powershell', 'run_in_terminal'],
]);
const FUNCTION_TOOL_NAMES = new Set([
  ...FILE_TOOLS,
  ...FILE_ALIASES.keys(),
  'run_in_terminal',
  ...TERMINAL_ALIASES.keys(),
]);
const FUNCTION_TOOL_IDENTIFIERS = new Set(
  [...FUNCTION_TOOL_NAMES].map((toolName) => `functions.${toolName}`),
);

function isRepeatedFunctionNamespace(toolName) {
  return typeof toolName === 'string' &&
    toolName.startsWith('functions.functions.');
}

export function normalizeEvent(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, reason: 'malformed-event' };
  }

  let hookEventName;
  let toolName;
  let toolInput;
  if (typeof raw.hook_event_name === 'string') {
    hookEventName = raw.hook_event_name;
    toolName = typeof raw.tool_name === 'string' ? raw.tool_name : null;
    toolInput = Object.hasOwn(raw, 'tool_input') ? raw.tool_input : null;
  } else if (typeof raw.toolName === 'string' && Object.hasOwn(raw, 'toolArgs')) {
    hookEventName = 'PreToolUse';
    toolName = raw.toolName;
    toolInput = raw.toolArgs;
  } else {
    return { valid: false, reason: 'unsupported-envelope' };
  }

  if (hookEventName !== 'PreToolUse' || !toolName) {
    return { valid: false, reason: 'unsupported-event' };
  }
  const tool = identifyTool(toolName);
  if (tool === 'unknown') {
    if (isRepeatedFunctionNamespace(toolName)) {
      return { valid: true, tool, toolInput: null, malformed: true };
    }
    return { valid: true, tool, toolInput: null, malformed: false };
  }
  if (typeof toolInput === 'string') {
    if (Buffer.byteLength(toolInput, 'utf8') > MAX_INPUT_BYTES) {
      return { valid: true, tool, toolInput: null, malformed: true };
    }
    try {
      const parsed = JSON.parse(toolInput);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        toolInput = parsed;
      } else if (tool === 'apply_patch' && typeof parsed === 'string') {
        toolInput = { patch: parsed };
      } else {
        return { valid: true, tool, toolInput: null, malformed: true };
      }
    } catch {
      if (tool === 'apply_patch') {
        toolInput = { patch: toolInput };
      } else {
        return { valid: true, tool, toolInput: null, malformed: true };
      }
    }
  }
  if (!toolInput || typeof toolInput !== 'object' || Array.isArray(toolInput)) {
    return { valid: true, tool, toolInput: null, malformed: true };
  }
  return { valid: true, tool, toolInput, malformed: false };
}

export function identifyTool(toolName) {
  if (typeof toolName !== 'string') return 'unknown';
  if (FUNCTION_TOOL_IDENTIFIERS.has(toolName)) {
    return identifyUnqualifiedTool(toolName.slice('functions.'.length));
  }
  return identifyUnqualifiedTool(toolName);
}

function identifyUnqualifiedTool(toolName) {
  if (FILE_TOOLS.has(toolName) || toolName === 'run_in_terminal') return toolName;
  if (FILE_ALIASES.has(toolName)) return FILE_ALIASES.get(toolName);
  if (TERMINAL_ALIASES.has(toolName)) return TERMINAL_ALIASES.get(toolName);
  return 'unknown';
}

export function normalizePath(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 4096) return null;
  if (value.trim().length === 0 || value.includes('\u0000')) return null;
  let path = value.replace(/\\+/g, '/');
  const absolute = path.startsWith('/');
  const drive = /^[A-Za-z]:/.test(path) ? path.slice(0, 2) : '';
  if (drive) path = path.slice(2);
  const prefix = absolute ? '/' : drive ? `${drive}/` : '';
  const parts = [];
  for (const part of path.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (parts.length && parts.at(-1) !== '..') parts.pop();
      else if (!absolute && !drive) parts.push('..');
      continue;
    }
    parts.push(part);
  }
  return (prefix + parts.join('/')).replace(/\/+/g, '/') || '.';
}

export function extractFileTarget(toolInput) {
  if (!toolInput || typeof toolInput !== 'object' || Array.isArray(toolInput)) return null;
  return typeof toolInput.filePath === 'string'
    ? toolInput.filePath
    : typeof toolInput.file_path === 'string'
      ? toolInput.file_path
      : null;
}

const TARGET_KEYS = new Set([
  'filePath', 'file_path', 'path', 'file', 'targetPath', 'sourcePath', 'destinationPath',
]);
const TARGET_COLLECTION_KEYS = new Set(['files', 'paths', 'edits', 'replacements']);
const MAX_TARGET_NODES = 512;
const MAX_TARGET_DEPTH = 12;

function collectStructuredTargets(value) {
  const targets = [];
  const visited = new Set();
  let nodeCount = 0;
  let valid = true;

  function visit(current, depth, collectionKind = null) {
    if (!valid) return;
    nodeCount += 1;
    if (nodeCount > MAX_TARGET_NODES || depth > MAX_TARGET_DEPTH) {
      valid = false;
      return;
    }
    if (typeof current === 'string') {
      if (collectionKind === 'files' || collectionKind === 'paths') {
        if (!current.trim()) valid = false;
        else targets.push(current);
      } else if (collectionKind === 'operations') {
        valid = false;
      }
      return;
    }
    if (!current || typeof current !== 'object') {
      if (collectionKind) valid = false;
      return;
    }
    if (Array.isArray(current)) {
      valid = false;
      return;
    }
    if (visited.has(current)) {
      valid = false;
      return;
    }
    visited.add(current);

    for (const [key, child] of Object.entries(current)) {
      if (TARGET_KEYS.has(key)) {
        if (typeof child !== 'string' || !child.trim()) {
          valid = false;
          return;
        }
        targets.push(child);
      } else if (TARGET_COLLECTION_KEYS.has(key)) {
        if (!Array.isArray(child) || child.length === 0) {
          valid = false;
          return;
        }
        const collectionType = key === 'files' || key === 'paths' ? key : 'operations';
        for (const item of child) {
          if (collectionType === 'operations' &&
              (!item || typeof item !== 'object' || Array.isArray(item))) {
            valid = false;
            return;
          }
          visit(item, depth + 1, collectionType);
        }
      } else if (child && typeof child === 'object') {
        if (Array.isArray(child)) {
          for (const item of child) {
            if (item && typeof item === 'object') visit(item, depth + 1);
          }
        } else {
          visit(child, depth + 1);
        }
      }
    }
    visited.delete(current);
  }

  if (!value || typeof value !== 'object' || Array.isArray(value)) return { valid: false, targets: [] };
  visit(value, 0);
  return { valid, targets: valid ? [...new Set(targets)] : [] };
}

function parsePatch(patch) {
  if (typeof patch !== 'string' || !patch.trim() ||
      Buffer.byteLength(patch, 'utf8') > MAX_INPUT_BYTES) {
    return { valid: false, targets: [] };
  }
  let source = patch;
  const trimmedSource = source.trim();
  if (trimmedSource.startsWith('"')) {
    try {
      const decoded = JSON.parse(trimmedSource);
      if (typeof decoded !== 'string') return { valid: false, targets: [] };
      source = decoded;
    } catch {
      return { valid: false, targets: [] };
    }
  }

  const lines = source.split(/\r?\n/);
  if (lines[0] !== '*** Begin Patch') return { valid: false, targets: [] };
  const targets = [];
  let index = 1;
  let ended = false;
  while (index < lines.length) {
    if (lines[index] === '*** End Patch') {
      ended = true;
      index += 1;
      break;
    }

    const operation = lines[index].match(/^\*\*\* (Add|Update|Delete) File:\s*(.*?)\s*$/);
    if (!operation || !operation[2]) return { valid: false, targets: [] };
    const kind = operation[1];
    targets.push(operation[2]);
    index += 1;

    let destination = null;
    if (kind === 'Update' && index < lines.length && lines[index].startsWith('*** Move to:')) {
      const move = lines[index].match(/^\*\*\* Move to:\s*(.*?)\s*$/);
      if (!move || !move[1]) return { valid: false, targets: [] };
      destination = move[1];
      targets.push(destination);
      index += 1;
    }

    const body = [];
    while (index < lines.length &&
        lines[index] !== '*** End Patch' &&
        !/^\*\*\* (?:Add|Update|Delete) File:/.test(lines[index])) {
      body.push(lines[index]);
      index += 1;
    }
    if (kind === 'Add' && (body.length === 0 || body.some((line) => !line.startsWith('+')))) {
      return { valid: false, targets: [] };
    }
    if (kind === 'Update' &&
        (!body.some((line) => /^@@(?:\s|$)/.test(line)) ||
         body.some((line) => !/^(?: |[+-]|\\|@@)/.test(line)))) {
      return { valid: false, targets: [] };
    }
    if (kind === 'Delete' && body.length > 0) return { valid: false, targets: [] };
    if (destination && kind !== 'Update') return { valid: false, targets: [] };
  }
  if (!ended || targets.length === 0 ||
      lines.slice(index).some((line) => line.trim() !== '')) {
    return { valid: false, targets: [] };
  }
  return { valid: true, targets: [...new Set(targets)] };
}

function getPatchInput(toolInput) {
  const hasPatch = Object.hasOwn(toolInput, 'patch');
  const hasContent = Object.hasOwn(toolInput, 'content');
  if (hasPatch === hasContent) return null;
  const value = hasPatch ? toolInput.patch : toolInput.content;
  return typeof value === 'string' ? value : null;
}

function collectFileTargets(toolName, toolInput) {
  const structured = collectStructuredTargets(toolInput);
  if (!structured.valid) return structured;
  if (toolName !== 'apply_patch') return structured;
  const patchInput = getPatchInput(toolInput);
  if (patchInput === null) return { valid: false, targets: [] };
  const patch = parsePatch(patchInput);
  return patch.valid
    ? { valid: true, targets: [...new Set([...structured.targets, ...patch.targets])] }
    : { valid: false, targets: [] };
}

export function extractFileTargets(toolName, toolInput) {
  return collectFileTargets(toolName, toolInput).targets;
}

function segments(normalized) {
  return normalized.split('/').filter(Boolean).map((part) => part.toLowerCase());
}

export function evaluateSensitivePath(filePath) {
  const normalized = normalizePath(filePath);
  if (!normalized) return { sensitive: false, reason: 'invalid-path' };
  const parts = segments(normalized);
  const basename = parts.at(-1) ?? '';

  if (parts.includes('.ssh') || parts.includes('.gnupg') ||
      parts.includes('.aws') || parts.includes('.docker') || parts.includes('.kube') ||
      (parts.includes('.config') && parts.includes('gcloud'))) {
    return { sensitive: true, reason: 'private-key-directory' };
  }
  if (parts.includes('.aws') && basename === 'credentials') {
    return { sensitive: true, reason: 'cloud-credential-store' };
  }
  if (parts.includes('.docker') && basename === 'config.json') {
    return { sensitive: true, reason: 'container-auth-config' };
  }
  if (parts.includes('.kube') && basename === 'config') {
    return { sensitive: true, reason: 'cluster-auth-config' };
  }
  if (parts.includes('.config') && parts.includes('gcloud') &&
      ['credentials.db', 'application_default_credentials.json'].includes(basename)) {
    return { sensitive: true, reason: 'cloud-credential-store' };
  }

  if (['.env.example', '.env.sample', '.env.template'].includes(basename)) {
    return { sensitive: false, reason: 'environment-template' };
  }
  if (basename === '.env' || basename === '.envrc' || /^\.env\.[a-z0-9_-]+(?:\.[a-z0-9_-]+)*$/i.test(basename)) {
    return { sensitive: true, reason: 'environment-secret-file' };
  }
  if (/^id_(rsa|dsa|ecdsa|ed25519|ecdsa_sk|ed25519_sk)$/.test(basename) || basename === 'identity') {
    return { sensitive: true, reason: 'ssh-private-key' };
  }
  if (/^id_(rsa|dsa|ecdsa|ed25519|ecdsa_sk|ed25519_sk)\.pub$/.test(basename) || basename.endsWith('.pub')) {
    return { sensitive: false, reason: 'public-key-file' };
  }
  if (['.npmrc', '.netrc', '.git-credentials', '.pgpass', '.my.cnf', '.s3cfg'].includes(basename)) {
    return { sensitive: true, reason: 'credential-store' };
  }
  if (/\.(key|p12|pfx|jks|keystore)$/i.test(basename)) {
    return { sensitive: true, reason: 'private-key-file' };
  }
  if (/^public(?:[-_.]|$).*\.pem$/i.test(basename) || basename === 'public.pem' || basename === 'public-key.pem') {
    return { sensitive: false, reason: 'public-key-file' };
  }
  if (/^private(?:[-_.]|$).*\.pem$/i.test(basename) || basename === 'private.pem') {
    return { sensitive: true, reason: 'private-key-file' };
  }
  if (/\.pem$/i.test(basename)) {
    return { sensitive: true, reason: 'private-key-file' };
  }
  return { sensitive: false, reason: 'not-sensitive' };
}

export function splitCompoundCommand(command) {
  if (typeof command !== 'string') return [];
  const parts = [];
  let current = '';
  let quote = null;
  let escaped = false;
  for (let i = 0; i < command.length && i < 32 * 1024; i += 1) {
    const char = command[i];
    if (escaped) { current += char; escaped = false; continue; }
    if (char === '\\' && quote !== "'") { escaped = true; current += char; continue; }
    if (quote) {
      if (char === quote) quote = null;
      current += char;
      continue;
    }
    if (char === "'" || char === '"') { quote = char; current += char; continue; }
    if (char === ';' || char === '\n' || char === '\r' ||
        ((char === '&' || char === '|') && command[i + 1] === char)) {
      if (current.trim()) parts.push(current.trim());
      current = '';
      if ((char === '&' || char === '|') && command[i + 1] === char) i += 1;
      continue;
    }
    if (char === '|') { if (current.trim()) parts.push(current.trim()); current = ''; continue; }
    current += char;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function tokenize(command) {
  return command.match(/(?:[^\s"']+)|(?:"[^"]*")|(?:'[^']*')/g)?.map((token) => {
    if ((token.startsWith('"') && token.endsWith('"')) || (token.startsWith("'") && token.endsWith("'"))) {
      return token.slice(1, -1);
    }
    return token;
  }) ?? [];
}

function executableTokens(tokens) {
  const index = tokens.findIndex((token) => !/^(?:sudo|env|command|nohup)$/i.test(token));
  return index < 0 ? [] : tokens.slice(index);
}

export function evaluateTerminalCommand(command) {
  if (typeof command !== 'string' || command.length === 0 || command.trim().length === 0 || command.includes('\u0000')) {
    return { action: 'deny', reason: 'Malformed terminal command.' };
  }
  if (command.length > 32 * 1024) {
    return { action: 'deny', reason: 'Terminal command is too large.' };
  }

  let approvalRequired = false;
  for (const segment of splitCompoundCommand(command)) {
    const tokens = tokenize(segment);
    if (tokens.length === 0) continue;
    const executable = executableTokens(tokens);
    const lower = executable.map((token) => token.toLowerCase());
    const base = lower[0] ?? '';

    if (base === 'rm' || /(?:^|\/)(rm)$/.test(base)) {
      if (lower.slice(1).some((token) => token === '-r' || token === '--recursive' || /^-[a-z]*r[a-z]*$/i.test(token))) {
        return { action: 'deny', reason: 'Destructive recursive deletion is restricted.' };
      }
    }

    if (base === 'git') {
      const subcommand = lower[1] ?? '';
      const args = lower.slice(2);
      if (subcommand === 'reset' && args.some((token) => ['--hard', '--merge', '--recurse-submodules'].includes(token))) {
        return { action: 'deny', reason: 'Destructive Git reset is restricted.' };
      }
      if (subcommand === 'clean' && args.some((token) => /^-[a-z]*[fdx][a-z]*$/.test(token) || token === '--force')) {
        return { action: 'deny', reason: 'Destructive Git cleanup is restricted.' };
      }
      if (subcommand === 'push') {
        if (args.includes('--force') || args.includes('-f') || args.includes('--force-with-lease') || args.some((token) => /^-[a-z]*f[a-z]*$/.test(token))) {
          return { action: 'deny', reason: 'Forced Git push is restricted.' };
        }
        approvalRequired = true;
      } else if (subcommand === 'commit') {
        approvalRequired = true;
      } else if (subcommand === 'branch' && args.some((token) => ['-d', '-D', '--delete'].includes(token))) {
        approvalRequired = true;
      } else if ((subcommand === 'checkout' || subcommand === 'restore') && args.some((token) => ['.', './', '--'].includes(token))) {
        return { action: 'deny', reason: 'Destructive repository restoration is restricted.' };
      } else if (subcommand === 'stash' && args.some((token) => ['clear', 'drop'].includes(token))) {
        return { action: 'deny', reason: 'Destructive repository cleanup is restricted.' };
      } else if (subcommand === 'rebase' && args.includes('--abort')) {
        approvalRequired = true;
      }
    }

    const exposure = new Set(['cat', 'less', 'more', 'head', 'tail', 'xxd', 'base64', 'grep', 'rg', 'sed', 'awk', 'cp', 'tar', 'zip']);
    if (exposure.has(base)) {
      for (const token of lower.slice(1)) {
        if (evaluateSensitivePath(token).sensitive) {
          return { action: 'deny', reason: 'Direct exposure of protected credential files is restricted.' };
        }
      }
    }

    const sqlExecutors = new Set(['psql', 'mysql', 'mysqlsh', 'sqlite3', 'sqlcmd']);
    if (sqlExecutors.has(base)) {
      const text = lower.join(' ');
      const hasExecutionFlag = (base === 'psql' && lower.slice(1).includes('-c')) ||
        (base === 'mysql' && lower.slice(1).includes('-e')) ||
        (base === 'mysqlsh' && lower.slice(1).some((token) => token === '-e' || token === '--execute')) ||
        (base === 'sqlcmd' && lower.slice(1).some((token) => token === '-q' || token === '-q' || token === '-q'));
      const sqliteExecution = base === 'sqlite3' && lower.length >= 3;
      if ((hasExecutionFlag || sqliteExecution) && (
        /\b(drop|truncate)\s+(database|table|schema)\b/.test(text) || /\bdelete\s+from\b/.test(text)
      )) {
        return { action: 'deny', reason: 'Destructive database operation is restricted.' };
      }
    }

    if (/^terraform\s+(destroy|apply\b.*-destroy\b)/.test(lower.join(' ')) || /^kubectl\s+delete\b/.test(lower.join(' ')) ||
        /^docker\s+(system\s+prune|volume\s+rm|rm\s+-f|compose\s+down\b.*-v)/.test(lower.join(' ')) ||
        /^helm\s+uninstall\b/.test(lower.join(' ')) || /^az\s+group\s+delete\b/.test(lower.join(' ')) ||
        /^aws\s+(ec2\s+terminate-instances|rds\s+delete-db-instance)/.test(lower.join(' ')) || /^gcloud\s+projects\s+delete\b/.test(lower.join(' '))) {
      return { action: 'deny', reason: 'Destructive infrastructure operation is restricted.' };
    }
  }
  return approvalRequired
    ? { action: 'ask', reason: 'Git operation requires explicit approval.' }
    : { action: 'neutral', reason: '' };
}

export function generatePolicyDecision(normalizedEvent) {
  if (!normalizedEvent.valid) return { action: 'deny', reason: 'Malformed or unsupported hook input.' };
  if (normalizedEvent.malformed) return { action: 'deny', reason: 'Malformed tool input.' };

  const tool = normalizedEvent.tool;
  if (tool === 'unknown') return { action: 'neutral', reason: '' };

  if (FILE_TOOLS.has(tool)) {
    const targetResult = collectFileTargets(tool, normalizedEvent.toolInput);
    const fileTargets = targetResult.targets;
    if (tool === 'apply_patch') {
      if (!targetResult.valid || fileTargets.length === 0) {
        return { action: 'deny', reason: 'Malformed patch operation input.' };
      }
    } else if (!targetResult.valid || fileTargets.length === 0) {
      if (tool === 'replace_string_in_file' || tool === 'multi_replace_string_in_file') {
        return { action: 'deny', reason: 'Malformed file replacement input.' };
      }
      return { action: 'deny', reason: 'Malformed file operation input.' };
    }

    for (const filePath of fileTargets) {
      const pathResult = evaluateSensitivePath(filePath);
      if (pathResult.reason === 'invalid-path') {
        return { action: 'deny', reason: 'Malformed file operation input.' };
      }
      if (pathResult.sensitive) {
        return { action: 'deny', reason: 'Access to protected sensitive files is restricted.' };
      }
    }
  }

  if (tool === 'run_in_terminal') {
    if (typeof normalizedEvent.toolInput.command !== 'string') {
      return { action: 'deny', reason: 'Malformed terminal command input.' };
    }
    return evaluateTerminalCommand(normalizedEvent.toolInput.command);
  }

  return { action: 'neutral', reason: '' };
}

export function formatRuntimeResponse(decision, contract = 'copilot') {
  if (!decision || typeof decision !== 'object') return {};
  if (decision.action === 'deny' || decision.action === 'ask') {
    const reason = typeof decision.reason === 'string' && decision.reason
      ? decision.reason
      : 'Tool operation requires policy review.';
    if (contract === 'legacy') {
      return {
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: decision.action,
          permissionDecisionReason: reason,
        },
      };
    }
    return {
      permissionDecision: decision.action,
      permissionDecisionReason: reason,
    };
  }
  return {};
}

export function evaluateRawInput(rawInput, maxBytes = MAX_INPUT_BYTES) {
  if (typeof rawInput !== 'string' || Buffer.byteLength(rawInput, 'utf8') > maxBytes) {
    return { action: 'deny', reason: 'Hook input exceeded the configured size limit.' };
  }
  let event;
  try { event = JSON.parse(rawInput); } catch {
    return { action: 'deny', reason: 'Malformed hook input.' };
  }
  return generatePolicyDecision(normalizeEvent(event));
}

export async function readBoundedInput(stream, maxBytes = MAX_INPUT_BYTES) {
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size > maxBytes) return null;
    chunks.push(bytes);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function main() {
  let decision;
  try {
    const rawInput = await readBoundedInput(stdin, MAX_INPUT_BYTES);
    decision = rawInput === null
      ? { action: 'deny', reason: 'Hook input exceeded the configured size limit.' }
      : evaluateRawInput(rawInput, MAX_INPUT_BYTES);
  } catch {
    decision = { action: 'deny', reason: 'Hook input could not be processed.' };
  }
  stdout.write(`${JSON.stringify(formatRuntimeResponse(decision, 'copilot'))}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
