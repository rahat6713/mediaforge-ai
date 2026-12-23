import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { spawnSync } from 'node:child_process';
import {
  MAX_INPUT_BYTES, evaluateRawInput, evaluateSensitivePath, evaluateTerminalCommand,
  extractFileTarget, formatRuntimeResponse, generatePolicyDecision, identifyTool,
  normalizeEvent, normalizePath, readBoundedInput, splitCompoundCommand,
} from './security-guard.mjs';

function event(toolName, toolInput, extra = {}) {
  return { hook_event_name: 'PreToolUse', tool_name: toolName, tool_input: toolInput, cwd: '/synthetic/repo', ...extra };
}
function decision(toolName, toolInput) {
  return generatePolicyDecision(normalizeEvent(event(toolName, toolInput)));
}
function patchFor(path) {
  return `*** Begin Patch\n*** Add File: ${path}\n+synthetic\n*** End Patch\n`;
}

test('normalizes and identifies all verified runtime tools', () => {
  assert.equal(identifyTool('run_in_terminal'), 'run_in_terminal');
  assert.equal(identifyTool('read_file'), 'read_file');
  assert.equal(identifyTool('create_file'), 'create_file');
  assert.equal(identifyTool('insert_edit_into_file'), 'insert_edit_into_file');
  assert.equal(normalizeEvent(event('read_file', { filePath: '.env.example' })).valid, true);
});

test('identifies canonical and allowlisted functions namespace tools without rewriting arguments', () => {
  const patch = patchFor('src/safe.ts');
  assert.equal(identifyTool('apply_patch'), 'apply_patch');
  assert.equal(identifyTool('functions.apply_patch'), 'apply_patch');
  const normalized = normalizeEvent(event('functions.apply_patch', { patch }));
  assert.equal(normalized.tool, 'apply_patch');
  assert.equal(normalized.toolInput.patch, patch);
  assert.equal(generatePolicyDecision(normalized).action, 'neutral');
});

test('classifies explicitly supported namespaced file and terminal aliases', () => {
  const fileTools = new Map([
    ['functions.read_file', 'read_file'],
    ['functions.view', 'read_file'],
    ['functions.create_file', 'create_file'],
    ['functions.create', 'create_file'],
    ['functions.insert_edit_into_file', 'insert_edit_into_file'],
    ['functions.edit', 'insert_edit_into_file'],
    ['functions.replace_string_in_file', 'replace_string_in_file'],
    ['functions.multi_replace_string_in_file', 'multi_replace_string_in_file'],
    ['functions.apply_patch', 'apply_patch'],
  ]);
  for (const [identifier, canonical] of fileTools) {
    assert.equal(identifyTool(identifier), canonical, identifier);
  }
  for (const [identifier, canonical] of [
    ['functions.run_in_terminal', 'run_in_terminal'],
    ['functions.bash', 'run_in_terminal'],
    ['functions.Bash', 'run_in_terminal'],
    ['functions.powershell', 'run_in_terminal'],
  ]) {
    assert.equal(identifyTool(identifier), canonical, identifier);
  }
  assert.equal(decision('functions.bash', { command: 'rm -rf /synthetic' }).action, 'deny');
  assert.equal(decision('functions.powershell', { command: 'git status' }).action, 'neutral');
});

test('preserves canonical aliases and rejects unknown or repeated namespaces', () => {
  for (const [identifier, canonical] of [
    ['view', 'read_file'],
    ['Read', 'read_file'],
    ['create', 'create_file'],
    ['Write', 'create_file'],
    ['edit', 'insert_edit_into_file'],
    ['Edit', 'insert_edit_into_file'],
    ['bash', 'run_in_terminal'],
    ['Bash', 'run_in_terminal'],
    ['powershell', 'run_in_terminal'],
  ]) {
    assert.equal(identifyTool(identifier), canonical, identifier);
  }
  for (const identifier of [
    'thirdparty.apply_patch',
    'vendor.functions.apply_patch',
    'functions.unlisted_tool',
    'functions.functions.apply_patch',
  ]) {
    assert.equal(identifyTool(identifier), 'unknown', identifier);
    if (identifier === 'functions.functions.apply_patch') {
      const normalized = normalizeEvent(event(identifier, { patch: patchFor('.env') }));
      assert.equal(normalized.malformed, true);
      assert.equal(generatePolicyDecision(normalized).action, 'deny');
    } else {
      assert.equal(decision(identifier, { patch: patchFor('.env') }).action, 'neutral');
    }
  }
});

test('namespaced patches retain protected target and malformed-input validation', () => {
  const protectedPatch = patchFor('.env');
  assert.equal(decision('functions.apply_patch', protectedPatch).action, 'deny');
  assert.equal(decision('functions.apply_patch', { patch: protectedPatch }).action, 'deny');
  assert.equal(decision('functions.apply_patch', JSON.stringify({ patch: protectedPatch })).action, 'deny');
  assert.equal(decision('functions.apply_patch', JSON.stringify(protectedPatch)).action, 'deny');
  assert.equal(decision('functions.apply_patch', { patch: 'not a patch' }).action, 'deny');

  const multiTargetPatch = '*** Begin Patch\n*** Add File: src/safe.ts\n+safe\n*** Add File: .env\n+protected\n*** End Patch\n';
  assert.equal(decision('functions.apply_patch', multiTargetPatch).action, 'deny');

  const movePatch = '*** Begin Patch\n*** Update File: src/safe.ts\n*** Move to: .env\n@@\n-old\n+new\n*** End Patch\n';
  assert.equal(decision('functions.apply_patch', movePatch).action, 'deny');
});

test('ordinary namespaced patch is neutral after successful canonical identification', () => {
  const normalized = normalizeEvent(event('functions.apply_patch', patchFor('src/safe.ts')));
  assert.equal(identifyTool('functions.apply_patch'), 'apply_patch');
  assert.equal(normalized.tool, 'apply_patch');
  assert.equal(generatePolicyDecision(normalized).action, 'neutral');
  assert.equal(decision('apply_patch', patchFor('src/safe.ts')).action, 'neutral');
});

test('protects sensitive reads, creations and modifications', () => {
  for (const tool of ['read_file', 'create_file', 'insert_edit_into_file']) {
    assert.equal(decision(tool, { filePath: '/home/demo/.env' }).action, 'deny');
    assert.equal(decision(tool, { filePath: '/workspace/config/.env.production' }).action, 'deny');
    assert.equal(decision(tool, { filePath: '/workspace/.ssh/id_ed25519' }).action, 'deny');
    assert.equal(decision(tool, { filePath: '/workspace/home/.npmrc' }).action, 'deny');
  }
});

test('handles nested, absolute and normalized traversal sensitive paths', () => {
  assert.equal(normalizePath('/workspace/a/../b/./.env.local'), '/workspace/b/.env.local');
  assert.equal(normalizePath('../../home/demo/.env.production'), '../../home/demo/.env.production');
  assert.equal(evaluateSensitivePath('/workspace/a/../.env.local').sensitive, true);
  assert.equal(evaluateSensitivePath('../../project/config/.env.production').sensitive, true);
  assert.equal(evaluateSensitivePath('config/secrets/private.pem').sensitive, true);
});

test('allows environment templates and ordinary source files', () => {
  for (const path of ['.env.example', '.env.sample', '.env.template']) {
    assert.equal(evaluateSensitivePath(path).sensitive, false);
  }
  assert.equal(evaluateSensitivePath('config/.env.production.template').sensitive, true);
});

test('protects common credential stores and private key files precisely', () => {
  const sensitive = ['/home/user/.ssh/id_rsa', '/home/user/.aws/credentials', '/home/user/.docker/config.json', '/home/user/.kube/config', '/home/user/.netrc', '/srv/cert/server.key', '/srv/cert/server.p12'];
  for (const path of sensitive) assert.equal(evaluateSensitivePath(path).sensitive, true, path);
  assert.equal(evaluateSensitivePath('/tmp/documentation/passwords.txt').sensitive, false);
});

test('extracts only filePath and ignores command-like content', () => {
  assert.equal(extractFileTarget({ filePath: 'src/app.ts', content: 'rm -rf /synthetic' }), 'src/app.ts');
  assert.equal(decision('insert_edit_into_file', { filePath: 'src/app.ts', code: 'rm -rf /synthetic' }).action, 'neutral');
  assert.equal(decision('create_file', { filePath: 'src/authentication.ts', content: 'Do not cat ~/.npmrc' }).action, 'neutral');
});

test('denies clearly destructive terminal operations', () => {
  for (const command of ['rm -rf /synthetic', 'sudo rm -r -- /synthetic', 'git reset --hard HEAD~1', 'git clean -fdx', 'git push --force origin main', 'git checkout -- .', 'git restore .', 'git stash clear']) {
    assert.equal(evaluateTerminalCommand(command).action, 'deny', command);
  }
});

test('requires approval for Git commit and push operations', () => {
  assert.equal(evaluateTerminalCommand('git commit -m "synthetic"').action, 'ask');
  assert.equal(evaluateTerminalCommand('git push origin main').action, 'ask');
  assert.equal(evaluateTerminalCommand('git branch -D synthetic').action, 'ask');
  assert.equal(evaluateTerminalCommand('git push --force-with-lease origin main').action, 'deny');
});

test('preserves normal development commands', () => {
  for (const command of ['git status', 'git diff', 'git log --oneline', 'node --version', 'npm test', 'pnpm lint', 'pnpm typecheck', 'npm run build']) {
    assert.equal(evaluateTerminalCommand(command).action, 'neutral', command);
  }
});

test('handles compound commands and destructive infrastructure operations', () => {
  assert.deepEqual(splitCompoundCommand('git status && rm -rf /tmp/x'), ['git status', 'rm -rf /tmp/x']);
  assert.equal(evaluateTerminalCommand('git status; rm -rf /synthetic').action, 'deny');
  assert.equal(evaluateTerminalCommand('echo ok || terraform destroy').action, 'deny');
  assert.equal(evaluateTerminalCommand('kubectl delete pod synthetic').action, 'deny');
  assert.equal(evaluateTerminalCommand('psql -c "DROP DATABASE synthetic"').action, 'deny');
  assert.equal(evaluateTerminalCommand('docker system prune -f').action, 'deny');
  assert.equal(evaluateTerminalCommand('az group delete --name synthetic').action, 'deny');
});

test('recognizes direct attempts to expose protected credential files', () => {
  for (const command of ['cat /home/demo/.env', 'cp ~/.npmrc /tmp/synthetic', 'grep secret ~/.ssh/id_ed25519', 'tar cf /tmp/out.tar /home/demo/.aws/credentials']) {
    assert.equal(evaluateTerminalCommand(command).action, 'deny', command);
  }
  assert.equal(evaluateTerminalCommand('node --version').action, 'neutral');
});

test('unknown tools retain neutral permission processing', () => {
  assert.equal(decision('glob', { pattern: '*.ts' }).action, 'neutral');
  assert.deepEqual(formatRuntimeResponse({ action: 'neutral', reason: '' }), {});
});

test('missing and malformed fields never silently pass known tools', () => {
  assert.equal(decision('read_file', {}).action, 'deny');
  assert.equal(decision('read_file', { filePath: 42 }).action, 'deny');
  assert.equal(decision('run_in_terminal', {}).action, 'deny');
  assert.equal(decision('run_in_terminal', { command: null }).action, 'deny');
  assert.equal(normalizeEvent({ hook_event_name: 'PreToolUse', tool_name: 'read_file' }).malformed, true);
});

test('oversized, malformed and unsupported inputs are deliberately denied', () => {
  assert.equal(evaluateRawInput('x'.repeat(MAX_INPUT_BYTES + 1)).action, 'deny');
  assert.equal(evaluateRawInput('{not-json').action, 'deny');
  assert.equal(evaluateRawInput('{"hook_event_name":"PostToolUse","tool_name":"Edit","tool_input":{}}').action, 'deny');
});

test('maps internal decisions to neutral, deny and ask runtime responses', () => {
  assert.deepEqual(formatRuntimeResponse({ action: 'neutral', reason: '' }), {});
  assert.deepEqual(formatRuntimeResponse({ action: 'deny', reason: 'Static denied explanation.' }, 'legacy'), {
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: 'Static denied explanation.' },
  });
  assert.deepEqual(formatRuntimeResponse({ action: 'ask', reason: 'Static approval explanation.' }, 'legacy'), {
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: 'Static approval explanation.' },
  });
  assert.deepEqual(formatRuntimeResponse({ action: 'deny', reason: 'Static denied explanation.' }), {
    permissionDecision: 'deny',
    permissionDecisionReason: 'Static denied explanation.',
  });
  assert.deepEqual(formatRuntimeResponse({ action: 'ask', reason: 'Static approval explanation.' }), {
    permissionDecision: 'ask',
    permissionDecisionReason: 'Static approval explanation.',
  });
  assert.deepEqual(formatRuntimeResponse({ action: 'deny', reason: 'Static denied explanation.' }, 'unrecognized'), {
    permissionDecision: 'deny',
    permissionDecisionReason: 'Static denied explanation.',
  });
});

test('bounded stdin rejects oversized streams and accepts bounded JSON', async () => {
  const small = JSON.stringify(event('read_file', { filePath: 'src/app.ts' }));
  assert.equal(await readBoundedInput(Readable.from([small]), MAX_INPUT_BYTES), small);
  assert.equal(await readBoundedInput(Readable.from(['x'.repeat(MAX_INPUT_BYTES + 1)]), MAX_INPUT_BYTES), null);
});

test('responses do not disclose sensitive values and no supplied command executes', () => {
  const response = formatRuntimeResponse(decision('read_file', { filePath: '/private/.env' }));
  const serialized = JSON.stringify(response);
  assert.doesNotMatch(serialized, /TOP_SECRET|private|\/\.env/);
  assert.equal(serialized.includes('protected sensitive'), true);
  assert.equal(evaluateRawInput(JSON.stringify(event('run_in_terminal', { command: 'rm -rf /TOP_SECRET_PLACEHOLDER' }))).action, 'deny');
  const marker = '/tmp/security-guard-must-not-exist';
  evaluateTerminalCommand(`touch ${marker}`);
  evaluateTerminalCommand(`rm -rf ${marker}`);
  assert.equal(decision('run_in_terminal', { command: `touch ${marker}` }).action, 'neutral');
});

test('supports established camelCase Copilot envelope without granting access', () => {
  const normalized = normalizeEvent({ toolName: 'view', toolArgs: { filePath: '.env.local' } });
  assert.equal(normalized.tool, 'read_file');
  assert.equal(generatePolicyDecision(normalized).action, 'deny');
  assert.deepEqual(formatRuntimeResponse({ action: 'neutral', reason: '' }), {});
});

test('protects environment-specific files including multi-suffix names', () => {
  for (const path of [
    '.env', '.envrc', '.env.development.local', '.env.production.local',
    '.env.test.local', '.env.staging.local', 'config/.env.preview.local',
  ]) assert.equal(evaluateSensitivePath(path).sensitive, true, path);
});

test('allows only exact approved environment template basenames', () => {
  for (const path of ['.env.example', '.env.sample', '.env.template']) {
    assert.equal(evaluateSensitivePath(path).sensitive, false, path);
  }
  for (const path of ['.env.production.example', '.env.development.sample', '.env.production.template', 'config/.env.production.template']) {
    assert.equal(evaluateSensitivePath(path).sensitive, true, path);
  }
});

test('sensitive directories cannot be overridden by template basenames', () => {
  assert.equal(evaluateSensitivePath('/home/user/.ssh/.env.example').sensitive, true);
  assert.equal(evaluateSensitivePath('/home/user/.gnupg/.env.template').sensitive, true);
  assert.equal(evaluateSensitivePath('/home/user/.aws/.env.sample').sensitive, true);
});

test('compound command precedence is deny over ask over neutral', () => {
  assert.equal(evaluateTerminalCommand('git status && git commit -m synthetic').action, 'ask');
  assert.equal(evaluateTerminalCommand('git commit -m synthetic && git status').action, 'ask');
  assert.equal(evaluateTerminalCommand('git commit -m synthetic && rm -rf /synthetic').action, 'deny');
  assert.equal(evaluateTerminalCommand('rm -rf /synthetic && git commit -m synthetic').action, 'deny');
  assert.equal(evaluateTerminalCommand('git status && git push origin main && echo ok').action, 'ask');
  assert.equal(evaluateTerminalCommand('git push origin main && git clean -fdx && git status').action, 'deny');
  assert.equal(evaluateTerminalCommand('git status && echo ok').action, 'neutral');
});

test('rejects whitespace-only and structurally malformed terminal commands', () => {
  for (const command of ['', '   ', '\t\r\n', 'ok\u0000command']) {
    assert.equal(evaluateTerminalCommand(command).action, 'deny');
  }
});

test('rejects malformed and oversized known file targets', () => {
  for (const tool of ['read_file', 'create_file', 'insert_edit_into_file']) {
    assert.equal(decision(tool, {}).action, 'deny');
    assert.equal(decision(tool, { filePath: 42 }).action, 'deny');
    assert.equal(decision(tool, { filePath: '' }).action, 'deny');
    assert.equal(decision(tool, { filePath: '   ' }).action, 'deny');
    assert.equal(decision(tool, { filePath: 'src/ok\u0000secret.ts' }).action, 'deny');
    assert.equal(decision(tool, { filePath: 'x'.repeat(4097) }).action, 'deny');
  }
  assert.equal(evaluateSensitivePath('   ').reason, 'invalid-path');
  assert.equal(evaluateSensitivePath('src/ok\u0000secret.ts').reason, 'invalid-path');
});

test('ordinary SQL text and searches do not trigger destructive database denial', () => {
  const neutral = [
    'rg "DROP TABLE" docs',
    'grep -R "DELETE FROM" src',
    'cat docs/sql-examples.txt',
    'echo "DROP DATABASE synthetic"',
  ];
  for (const command of neutral) assert.equal(evaluateTerminalCommand(command).action, 'neutral', command);
  assert.equal(evaluateTerminalCommand('psql -c "SELECT 1"').action, 'neutral');
});

test('recognized SQL execution contexts deny destructive statements', () => {
  for (const command of [
    'psql -c "DROP DATABASE synthetic"',
    'psql -c "TRUNCATE TABLE users"',
    'mysql -e "DELETE FROM users"',
    'sqlite3 synthetic.db "DROP TABLE users"',
    'sqlcmd -Q "DROP SCHEMA synthetic"',
  ]) assert.equal(evaluateTerminalCommand(command).action, 'deny', command);
});

test('distinguishes public key names from private key names', () => {
  assert.equal(evaluateSensitivePath('/tmp/id_ed25519.pub').sensitive, false);
  assert.equal(evaluateSensitivePath('/tmp/public.pem').sensitive, false);
  assert.equal(evaluateSensitivePath('/tmp/public-key.pem').sensitive, false);
  assert.equal(evaluateSensitivePath('/tmp/id_ed25519').sensitive, true);
  assert.equal(evaluateSensitivePath('/tmp/private.pem').sensitive, true);
  assert.equal(evaluateSensitivePath('/tmp/server.key').sensitive, true);
});

test('credential filename matching uses exact sensitive names', () => {
  assert.equal(evaluateSensitivePath('/tmp/npmrc-backup').sensitive, false);
  assert.equal(evaluateSensitivePath('/tmp/my.netrc.example').sensitive, false);
  assert.equal(evaluateSensitivePath('/tmp/.aws-credentials').sensitive, false);
  assert.equal(evaluateSensitivePath('/tmp/password-helper.js').sensitive, false);
  assert.equal(evaluateSensitivePath('/tmp/.netrc').sensitive, true);
});

const patch = (body) => `*** Begin Patch\n${body}\n*** End Patch`;
const updatePatch = (path, move = '') =>
  `*** Update File: ${path}\n${move ? `*** Move to: ${move}\n` : ''}@@\n-old\n+new`;

test('accepts validated raw, object, serialized-object and JSON-encoded patch arguments', () => {
  const valid = patch('*** Add File: src/new.ts\n+export const value = 1;');
  for (const input of [
    valid,
    { patch: valid },
    { patch: JSON.stringify(valid) },
    { patch: ` ${JSON.stringify(valid)} ` },
    JSON.stringify({ patch: valid }),
    JSON.stringify(valid),
    { content: valid },
  ]) {
    assert.equal(decision('apply_patch', input).action, 'neutral');
  }
  assert.equal(decision('apply_patch', {
    patch: patch('*** Add File: src/safe.ts\n+*** Add File: .env\n+ordinary body'),
  }).action, 'neutral');
});

test('rejects malformed, empty, incomplete and targetless patches', () => {
  for (const input of [
    '',
    'not a patch',
    patch(''),
    '*** Begin Patch\n*** Add File: src/new.ts\n*** End Patch',
    patch('*** Update File: src/app.ts\n-old\n+new'),
    patch('*** Add File: \n+content'),
    { patch: patch('*** Add File: src/a.ts\n+ok'), content: patch('*** Add File: src/b.ts\n+ok') },
    { patch: 42 },
  ]) {
    assert.equal(decision('apply_patch', input).action, 'deny');
  }
  assert.equal(decision('apply_patch', { patch: patch('*** Delete File: src/remove.ts') }).action, 'neutral');
});

test('validates every add, update, delete, move source and destination target', () => {
  const ordinary = patch([
    '*** Add File: src/new.ts',
    '+new',
    updatePatch('src/app.ts'),
    '*** Delete File: src/remove.ts',
    updatePatch('src/old.ts', 'src/renamed.ts'),
  ].join('\n'));
  assert.equal(decision('apply_patch', { patch: ordinary }).action, 'neutral');

  for (const target of [
    '.env',
    'src/../.env.production',
    '/home/synthetic/.ssh/id_ed25519',
  ]) {
    assert.equal(decision('apply_patch', { patch: patch(`*** Add File: ${target}\n+secret`) }).action, 'deny');
    assert.equal(decision('apply_patch', {
      patch: patch(`${updatePatch('src/safe.ts')}\n*** Update File: ${target}\n@@\n-old\n+new`),
    }).action, 'deny');
  }
  assert.equal(decision('apply_patch', {
    patch: patch(updatePatch('.env', 'src/safe.ts')),
  }).action, 'deny');
});

test('recognizes file_path and nested operations without skipping malformed targets', () => {
  assert.equal(decision('read_file', { file_path: 'src/app.ts' }).action, 'neutral');
  assert.equal(decision('create_file', { files: [{ file_path: 'src/a.ts' }, { filePath: 'src/b.ts' }] }).action, 'neutral');
  assert.equal(decision('insert_edit_into_file', {
    edits: [{ file_path: 'src/a.ts' }, { metadata: { destinationPath: '.env' } }],
  }).action, 'deny');
  assert.equal(decision('insert_edit_into_file', {
    filePath: 'src/safe.ts',
    edits: [{ filePath: 'src/also-safe.ts', destinationPath: 7 }],
  }).action, 'deny');
  assert.equal(decision('create_file', { paths: ['src/a.ts', '.env'] }).action, 'deny');
  assert.equal(decision('create_file', { files: [{ filePath: 'src/a.ts' }, null] }).action, 'deny');
});

test('handles single and multiple replacements and rejects malformed replacement operations', () => {
  assert.equal(decision('replace_string_in_file', {
    file_path: 'src/app.ts', oldString: 'before', newString: 'after',
  }).action, 'neutral');
  assert.equal(decision('multi_replace_string_in_file', {
    replacements: [
      { filePath: 'src/a.ts', oldString: 'a', newString: 'b' },
      { file_path: 'src/b.ts', oldString: 'c', newString: 'd' },
    ],
  }).action, 'neutral');
  assert.equal(decision('multi_replace_string_in_file', {
    replacements: [{ filePath: 'src/a.ts' }, { file_path: '.env' }],
  }).action, 'deny');
  for (const input of [{}, { replacements: [] }, { replacements: [null] }]) {
    assert.equal(decision('multi_replace_string_in_file', input).action, 'deny');
  }
});

test('identifies known tools before parsing and keeps genuinely unknown tools neutral', () => {
  const malformedRead = normalizeEvent(event('read_file', 'not-json'));
  assert.equal(malformedRead.tool, 'read_file');
  assert.equal(malformedRead.malformed, true);
  assert.equal(generatePolicyDecision(malformedRead).action, 'deny');
  assert.equal(decision('run_in_terminal', 'git status').action, 'deny');
  assert.equal(decision('unrecognized_tool', 'not-json').action, 'neutral');
  assert.equal(decision('unrecognized_tool', null).action, 'neutral');
});

test('denies oversized patch arguments within bounded normalization', () => {
  const normalized = normalizeEvent(event('apply_patch', 'x'.repeat(MAX_INPUT_BYTES + 1)));
  assert.equal(normalized.tool, 'apply_patch');
  assert.equal(normalized.malformed, true);
  assert.equal(generatePolicyDecision(normalized).action, 'deny');
});

test('CLI emits only the top-level Copilot response for deny, ask and neutral decisions', () => {
  const run = (input) => spawnSync(process.execPath, ['scripts/hooks/security-guard.mjs'], {
    input: JSON.stringify(input),
    encoding: 'utf8',
  });
  const denied = run(event('read_file', { filePath: '/private/.env' }));
  assert.equal(denied.status, 0);
  assert.equal(denied.stderr, '');
  assert.deepEqual(JSON.parse(denied.stdout), {
    permissionDecision: 'deny',
    permissionDecisionReason: 'Access to protected sensitive files is restricted.',
  });
  const asked = run(event('run_in_terminal', { command: 'git commit -m synthetic' }));
  assert.equal(asked.status, 0);
  assert.equal(asked.stderr, '');
  assert.deepEqual(JSON.parse(asked.stdout), {
    permissionDecision: 'ask',
    permissionDecisionReason: 'Git operation requires explicit approval.',
  });
  const neutral = run(event('read_file', { filePath: 'src/app.ts' }));
  assert.equal(neutral.status, 0);
  assert.equal(neutral.stderr, '');
  assert.deepEqual(JSON.parse(neutral.stdout), {});
});

test('CLI applies equivalent policy to canonical and namespaced synthetic stdin cases', () => {
  const protectedPatch = patchFor('.env');
  const ordinaryPatch = patchFor('src/safe.ts');
  const cases = [
    ['canonical protected raw patch', event('apply_patch', protectedPatch), 'deny'],
    ['namespaced protected raw patch', event('functions.apply_patch', protectedPatch), 'deny'],
    ['canonical protected object patch', event('apply_patch', { patch: protectedPatch }), 'deny'],
    ['namespaced protected object patch', event('functions.apply_patch', { patch: protectedPatch }), 'deny'],
    ['namespaced serialized protected object patch', event('functions.apply_patch', JSON.stringify({ patch: protectedPatch })), 'deny'],
    ['namespaced JSON-encoded raw patch', event('functions.apply_patch', JSON.stringify(protectedPatch)), 'deny'],
    ['canonical ordinary patch', event('apply_patch', ordinaryPatch), 'neutral'],
    ['namespaced ordinary patch', event('functions.apply_patch', ordinaryPatch), 'neutral'],
    ['lifecycle toolCalls envelope', { hook_event_name: 'PreToolUse', toolCalls: [{ name: 'functions.apply_patch', arguments: protectedPatch }] }, 'deny'],
  ];

  for (const [label, input, expected] of cases) {
    const result = spawnSync(process.execPath, ['scripts/hooks/security-guard.mjs'], {
      input: JSON.stringify(input),
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, label);
    assert.equal(result.stderr, '', label);
    const response = JSON.parse(result.stdout);
    assert.equal(response.permissionDecision ?? 'neutral', expected, label);
    if (expected === 'deny') {
      assert.equal(response.permissionDecisionReason, label === 'lifecycle toolCalls envelope'
        ? 'Malformed or unsupported hook input.'
        : 'Access to protected sensitive files is restricted.');
    } else {
      assert.deepEqual(response, {}, label);
    }
  }
});

test('permission reasons do not disclose supplied paths, commands or secrets', () => {
  const secretPath = '/synthetic/.env';
  const secretCommand = 'git commit -m PRIVATE_COMMIT_TITLE';
  for (const result of [
    formatRuntimeResponse(decision('read_file', { filePath: secretPath })),
    formatRuntimeResponse(decision('run_in_terminal', { command: secretCommand })),
  ]) {
    const output = JSON.stringify(result);
    assert.doesNotMatch(output, /synthetic|\.env|PRIVATE_COMMIT_TITLE|git commit/);
  }
});
