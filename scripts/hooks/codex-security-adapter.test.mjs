import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { handleCodexInput } from './codex-security-adapter.mjs';
import { evaluateRawInput, formatRuntimeResponse, MAX_INPUT_BYTES } from './security-guard.mjs';

const event = (tool_name, tool_input) => ({
  hook_event_name: 'PreToolUse', tool_name, tool_input, cwd: '/synthetic/repo',
  model: 'synthetic', permission_mode: 'default', session_id: 'session',
  tool_use_id: 'tool', turn_id: 'turn', transcript_path: null,
});
const shell = (command) => event('Bash', { command });
const patchBody = (body) => `*** Begin Patch\n${body}\n*** End Patch`;
const patch = (target) => patchBody(`*** Add File: ${target}\n+fixture`);
const update = (target, destination) =>
  `*** Update File: ${target}\n${destination ? `*** Move to: ${destination}\n` : ''}@@\n-old\n+new`;
const protectedPath = /^Access to protected sensitive files is restricted\.$/;
const send = (value) => handleCodexInput(Readable.from([JSON.stringify(value)]));
const sendPatch = (input) => send(event('apply_patch', input));

function denied(result, reason = /\S/) {
  const message = result.hookSpecificOutput?.permissionDecisionReason;
  assert.equal(typeof message, 'string');
  assert.match(message, reason);
  assert.deepEqual(result, {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: message,
    },
  });
}

test('registration selects only adapted tools and pins both reviewed scripts', () => {
  const config = JSON.parse(readFileSync('.codex/hooks.json', 'utf8'));
  assert.deepEqual(Object.keys(config.hooks), ['PreToolUse']);
  assert.equal(config.hooks.PreToolUse.length, 1);
  const [{ matcher, hooks }] = config.hooks.PreToolUse;
  assert.equal(matcher, '^(Bash|exec_command|apply_patch)$');
  assert.equal(hooks.length, 1);
  assert.equal(hooks[0].type, 'command');
  assert.equal(hooks[0].timeout, 5);
  const { command } = hooks[0];
  assert.ok(command.includes('/versions/node/v' + readFileSync('.nvmrc', 'utf8').trim() + '/bin/node'));
  assert.ok(command.includes('sha256sum --check --status'));
  for (const file of ['scripts/hooks/codex-security-adapter.mjs', 'scripts/hooks/security-guard.mjs']) {
    const digest = createHash('sha256').update(readFileSync(file)).digest('hex');
    assert.ok(command.includes(digest + '  ' + file), file);
  }
  assert.doesNotMatch(command, /inspect-tool-schema/);
});

test('ordinary shell commands leave sandbox permissions unchanged', async () => {
  for (const command of ['git status', 'cat src/app.ts', 'corepack pnpm security:test']) {
    assert.deepEqual(await send(shell(command)), {});
    assert.deepEqual(await send(event('exec_command', { cmd: command, sandbox_permissions: 'require_escalated' })), {});
  }
});

test('shell adapters apply the shared credential and destructive-operation policies', async () => {
  for (const command of [
    'cat .env.synthetic', 'cat .aws/credentials', 'head test.key', 'cat .ssh/config',
    'rm -rf synthetic', 'git reset --hard', 'psql -c "DROP TABLE synthetic"', 'terraform destroy',
  ]) {
    const policy = evaluateRawInput(JSON.stringify(shell(command)));
    assert.equal(policy.action, 'deny');
    for (const request of [shell(command), event('exec_command', { cmd: command })]) {
      const result = await send(request);
      denied(result);
      assert.equal(result.hookSpecificOutput.permissionDecisionReason, policy.reason);
    }
  }
});

test('Copilot retains ask while Codex denies without granting approval', async () => {
  for (const command of ['git commit -m synthetic', 'git push', 'git branch -D synthetic']) {
    const copilot = evaluateRawInput(JSON.stringify({ toolName: 'bash', toolArgs: { command } }));
    assert.equal(formatRuntimeResponse(copilot).permissionDecision, 'ask');
    denied(await send(shell(command)), /Owner approval/);
    denied(await send(event('exec_command', { cmd: command })), /Owner approval/);
  }
});

test('raw, patch and command inputs distinguish permitted creations from protected targets', async () => {
  const representations = (text) => [text, { patch: text }, { command: text }];
  for (const target of ['src/example.ts', '.env.example', '.env.sample', 'config/.env.template']) {
    for (const input of representations(patch(target))) {
      assert.deepEqual(await sendPatch(input), {}, target);
    }
  }
  for (const target of ['.env.synthetic', 'fixture.key', '.kube/example']) {
    for (const input of representations(patch(target))) {
      denied(await sendPatch(input), protectedPath);
    }
  }
});

test('command patches leave ordinary updates, deletions and moves neutral', async () => {
  for (const body of [
    update('src/a.ts'),
    '*** Delete File: src/a.ts',
    update('src/a.ts', 'src/b.ts'),
  ]) {
    assert.deepEqual(await sendPatch({ command: patchBody(body) }), {}, body);
  }
});

test('command patches check protected updates, deletions and both ends of moves', async () => {
  for (const body of [
    update('config/.env.synthetic.local'),
    '*** Delete File: nested/keys/fixture.key',
    update('src/tmp/../../.ssh/.env.example'),
    update('src/a.ts', 'nested/.kube/config'),
    update('keys/id_ed25519', 'src/a.ts'),
  ]) {
    denied(await sendPatch({ command: patchBody(body) }), protectedPath);
  }
});

test('a protected target anywhere in a multi-file command patch denies the whole patch', async () => {
  const sendBatch = ([add, edit, remove]) => sendPatch({
    command: patchBody(`*** Add File: ${add}\n+fixture\n${update(edit)}\n*** Delete File: ${remove}`),
  });
  const targets = ['src/a.ts', 'src/b.ts', 'src/c.ts'];
  assert.deepEqual(await sendBatch(targets), {});
  for (const index of targets.keys()) {
    denied(await sendBatch(targets.with(index, '.env.synthetic')), protectedPath);
  }
});

test('command patch content is inert and protected denials disclose neither paths nor payloads', async () => {
  const command = patchBody('*** Add File: src/demo.txt\n+git push\n+cat .env.synthetic\n+SYNTHETIC_PRIVATE_VALUE');
  assert.deepEqual(await sendPatch({ command }), {});
  denied(await sendPatch({ command: command.replace('src/demo.txt', 'nested/.env.synthetic') }), protectedPath);
});

test('updates, moves and deletes check all patch targets, without scanning content as commands', async () => {
  const raw = '*** Begin Patch\n*** Update File: src/a.ts\n@@\n-old\n+git push\n*** End Patch';
  assert.deepEqual(await sendPatch(raw), {});
  for (const body of [
    raw.replace('src/a.ts', '.env.synthetic'),
    raw.replace('@@', '*** Move to: .env.synthetic\n@@'),
    raw.replace('*** End Patch', '*** Delete File: .env.synthetic\n*** End Patch'),
  ]) denied(await sendPatch(body), protectedPath);
});

test('protected directory context is restricted without accessing targets', async () => {
  denied(await send({ ...shell('cat config'), cwd: '/synthetic/.ssh' }), /directory/);
  denied(await send(event('exec_command', { cmd: 'cat config', workdir: '.kube' })), /directory/);
  for (const key of ['cwd', 'workdir']) {
    const command = patch('config');
    assert.deepEqual(await sendPatch({ command, [key]: 'src' }), {});
    denied(await sendPatch({ command, [key]: '.kube' }), /^Restricted working directory\.$/);
  }
});

test('missing envelope fields and invalid types cannot pass', async () => {
  const request = shell('git status');
  for (const key of Object.keys(request)) {
    const copy = { ...request };
    delete copy[key];
    denied(await send(copy));
  }
  for (const value of [
    [], null, { ...request, model: false }, { ...request, permission_mode: 'unexpected' },
    { ...request, transcript_path: [] }, { ...request, tool_name: ' ' },
  ]) denied(await send(value));
});

test('unsupported tools, permission requests and Copilot events never grant access', async () => {
  denied(await send(event('unrelated', {})), /Unsupported tool/);
  denied(await send({ ...shell('git status'), hook_event_name: 'PermissionRequest' }), /Invalid/);
  denied(await send({ toolName: 'bash', toolArgs: { command: 'git status' } }), /Invalid/);
});

test('malformed, ambiguous or targetless tool inputs are denied', async () => {
  for (const request of [
    event('Bash', null), shell(' '), shell(['git']), event('exec_command', { command: 'git status' }),
    event('exec_command', { cmd: 'git status', command: 'git push' }),
    event('apply_patch', {}), event('apply_patch', 'invalid'),
    event('apply_patch', { patch: patch('safe'), content: patch('.env.synthetic') }),
  ]) denied(await send(request));
});

test('patch objects require exactly one representation and reject unexpected properties', async () => {
  const ordinary = patch('src/a.ts');
  const sensitive = patch('.env.synthetic');
  for (const input of [
    { cwd: 'src' }, { content: ordinary }, { cmd: ordinary },
    { command: ordinary, patch: ordinary },
    { command: ordinary, patch: sensitive }, { command: sensitive, patch: ordinary },
    { command: ordinary, patch: null }, { patch: ordinary, command: '' },
    { command: ordinary, content: sensitive }, { command: ordinary, cmd: sensitive },
    { command: ordinary, filePath: '.env.synthetic' }, { patch: ordinary, extra: false },
  ]) {
    denied(await sendPatch(input), /^Invalid Codex patch input\.$/);
  }
});

test('patch text must be a nonblank string without NUL bytes', async () => {
  for (const value of ['', ' \t\n', null, false, 42, [patch('safe')], { content: patch('safe') }, patch('a\0b')]) {
    for (const input of [value, { command: value }, { patch: value }]) {
      denied(await sendPatch(input), /^Invalid Codex patch input\.$/);
    }
  }
});

test('invalid, incomplete and targetless command patches reach patch syntax validation', async () => {
  for (const command of [
    'git status', '*** Begin Patch\n*** End Patch',
    '*** Begin Patch\n*** Add File: src/a.ts\n+unfinished',
    patchBody('*** Add File: \n+fixture'), patchBody('*** Add File: src/a.ts'),
    patchBody('*** Update File: src/a.ts\n-old\n+new'),
    patchBody('*** Update File: src/a.ts\n*** Move to:\n@@\n-old\n+new'),
    patch('src/a.ts') + '\n' + patch('.env.synthetic'),
  ]) {
    denied(await sendPatch({ command }), /^Malformed patch operation input\.$/);
  }
});

test('oversized command patches are denied before evaluating an otherwise valid addition', async () => {
  const command = patchBody('*** Add File: src/a.ts\n+' + 'x'.repeat(MAX_INPUT_BYTES));
  denied(await sendPatch({ command }), /^Codex hook input exceeded the size limit\.$/);
});

test('oversized multibyte input across chunks is denied before parsing', async () => {
  const half = 'é'.repeat(MAX_INPUT_BYTES / 4);
  denied(await handleCodexInput(Readable.from([half, half, 'x'])), /size limit/);
});

test('parse and stream failures emit only a fixed denial', async () => {
  const broken = Readable.from((async function* () {
    yield '{';
    throw new Error('SYNTHETIC_PRIVATE_VALUE');
  })());
  for (const input of [broken, Readable.from(['{SYNTHETIC_PRIVATE_VALUE'])]) {
    const output = await handleCodexInput(input);
    denied(output, /could not evaluate/);
    assert.doesNotMatch(JSON.stringify(output), /SYNTHETIC_PRIVATE_VALUE/);
  }
});

test('standalone adapter emits only safe JSON and never executes intercepted text', () => {
  for (const request of [shell('printf SYNTHETIC_PRIVATE_VALUE'), shell('cat .env.SYNTHETIC_PRIVATE_VALUE')]) {
    const result = spawnSync(process.execPath, ['scripts/hooks/codex-security-adapter.mjs'], {
      input: JSON.stringify(request), encoding: 'utf8',
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0);
    assert.equal(result.stderr, '');
    assert.doesNotMatch(result.stdout, /SYNTHETIC_PRIVATE_VALUE/);
    const output = JSON.parse(result.stdout);
    if (request.tool_input.command.startsWith('cat')) denied(output);
    else assert.deepEqual(output, {});
  }
});
