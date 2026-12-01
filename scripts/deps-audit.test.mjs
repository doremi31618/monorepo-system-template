import { afterEach, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { runDepsAudit } from './deps-audit.mjs';

const script = resolve(import.meta.dirname, 'deps-audit.mjs');
const plainAudit = ['audit', '--audit-level', 'high'];
const exceptionAudit = [...plainAudit, '--ignore', 'GHSA-3r8g-jcqq-3p5j'];
const beforeExpiry = new Date('2026-12-01T00:00:00Z');
// Each case spawns a real (fake-audit) process, so allow more than the 5s default.
const timeout = 60_000;

const temporaryDirectories = [];
afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function temporaryDirectory() {
  const directory = mkdtempSync(join(tmpdir(), 'deps-audit-'));
  temporaryDirectories.push(directory);
  return directory;
}

// Stands in for the `bun` executable that deps:audit spawns: records argv,
// prints the configured output and exits with the configured status/signal.
function fakeAudit({ exit = 0, output = '', signal = '' } = {}) {
  const directory = temporaryDirectory();
  const argvFile = join(directory, 'argv.json');
  const bin = join(directory, 'bin');
  mkdirSync(bin);
  writeFileSync(
    join(bin, 'bun'),
    `#!/usr/bin/env node
require('node:fs').writeFileSync(${JSON.stringify(argvFile)}, JSON.stringify(process.argv.slice(2)));
process.stdout.write(${JSON.stringify(output)});
if (${JSON.stringify(signal)}) process.kill(process.pid, ${JSON.stringify(signal)});
else process.exit(${exit});
`,
  );
  chmodSync(join(bin, 'bun'), 0o755);
  return {
    path: `${bin}:${process.env.PATH}`,
    argv: () => JSON.parse(readFileSync(argvFile, 'utf8')),
  };
}

const kitRecord = (version) =>
  `["@sveltejs/kit@${version}", "", { "dependencies": { "devalue": "^5.8.1", }, }, "sha512-x"]`;

// A minimal repository that satisfies every exception condition; tests override
// single files (string content) or remove them (null).
function lockfile(packages) {
  const records = Object.entries(packages).map(([key, record]) => `    ${JSON.stringify(key)}: ${record},`);
  return `{
  "lockfileVersion": 1,
  "workspaces": {
    "": { "name": "fixture", },
  },
  "packages": {
${records.join('\n')}
  },
}
`;
}
const devalueRecord = '["devalue@5.9.4", "", {}, "sha512-y"]';

const baseRepository = {
  'package.json': JSON.stringify({ workspaces: ['apps/*', 'packages/svelte/*'] }),
  'bun.lock': lockfile({ '@sveltejs/kit': kitRecord('2.70.3'), devalue: devalueRecord }),
  'apps/web/package.json': JSON.stringify({ name: 'web', devDependencies: { '@sveltejs/kit': '^2.70.3' } }),
  'apps/web/svelte.config.js': 'export default { kit: { experimental: {} } };\n',
  'apps/web/src/routes/+page.svelte': '<h1>web</h1>\n',
  'apps/storybook/package.json': JSON.stringify({ name: 'storybook', devDependencies: { '@sveltejs/kit': '^2.70.3' } }),
  'apps/storybook/svelte.config.js': 'export default { kit: {} };\n',
  'apps/api/package.json': JSON.stringify({ name: 'api', dependencies: { nodemailer: '^10.1.4' } }),
  'packages/svelte/ui/package.json': JSON.stringify({ name: 'ui', devDependencies: { svelte: '^5.0.0' } }),
  'packages/svelte/ui/svelte.config.js': 'export default {};\n',
};

function repository(overrides = {}) {
  const root = temporaryDirectory();
  for (const [file, content] of Object.entries({ ...baseRepository, ...overrides })) {
    if (content === null) continue;
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content);
  }
  return root;
}

const localWorkItem = (audit, workItem = 'TP-UI-01-DEP') => ({ PATH: audit.path, TP_WORK_ITEM: workItem });
const localWithout = (audit) => ({ PATH: audit.path });

const repositoryName = 'owner/monorepo';
function pullRequest({ base = 'dev', head = 'feat/TP-UI-01-DEP-audit-remediation', headRepository = repositoryName, fork = false } = {}) {
  return {
    repository: { full_name: repositoryName },
    pull_request: {
      base: { ref: base, repo: { full_name: repositoryName } },
      head: { ref: head, repo: { full_name: headRepository, fork } },
    },
  };
}

// GitHub Actions context as the runner provides it: env plus the event payload file.
function githubActions({ event = 'pull_request', payload = pullRequest(), extra = {} } = {}) {
  return (audit) => {
    const eventPath = join(temporaryDirectory(), 'event.json');
    writeFileSync(eventPath, typeof payload === 'string' ? payload : JSON.stringify(payload));
    const pr = typeof payload === 'object' ? payload.pull_request : undefined;
    return {
      PATH: audit.path,
      CI: 'true',
      GITHUB_ACTIONS: 'true',
      GITHUB_EVENT_NAME: event,
      GITHUB_EVENT_PATH: eventPath,
      GITHUB_REPOSITORY: repositoryName,
      ...(event.startsWith('pull_request') && pr ? { GITHUB_BASE_REF: pr.base.ref, GITHUB_HEAD_REF: pr.head.ref } : {}),
      ...extra,
    };
  };
}

async function auditArgv({ now = beforeExpiry, env, root = repository() }) {
  const audit = fakeAudit({ exit: 0 });
  const result = await runDepsAudit({ now, env: env(audit), root });
  expect(result.code).toBe(0);
  return audit.argv();
}

function runCli(env, args = []) {
  return spawnSync(process.execPath, [script, ...args], { env, encoding: 'utf8' });
}

describe('deps:audit CLI', () => {
  test('runs the plain high-level audit locally without a work item and keeps its exit status', () => {
    const failing = fakeAudit({ exit: 1 });
    const result = runCli({ PATH: failing.path, HOME: process.env.HOME });

    expect(failing.argv()).toEqual(plainAudit);
    expect(result.status).toBe(1);

    const passing = fakeAudit({ exit: 0 });
    expect(runCli({ PATH: passing.path, HOME: process.env.HOME }).status).toBe(0);
    expect(passing.argv()).toEqual(plainAudit);
  }, timeout);

  test('passes the audit output and failure status through unchanged, including network errors', () => {
    const output = '{"error":"audit request failed: ECONNRESET"}\n';
    const audit = fakeAudit({ exit: 2, output });
    const result = runCli({ PATH: audit.path });

    expect(result.status).toBe(2);
    expect(result.stdout).toBe(output);
  }, timeout);

  test('never turns a signal-terminated or unstartable audit into success', () => {
    const killed = fakeAudit({ signal: 'SIGTERM' });
    const result = runCli({ PATH: killed.path });
    expect(killed.argv()).toEqual(plainAudit);
    expect(result.signal).toBe('SIGTERM');

    const emptyBin = temporaryDirectory();
    const missing = spawnSync(process.execPath, [script], { env: { PATH: emptyBin }, encoding: 'utf8' });
    expect(missing.status).not.toBe(0);
    expect(missing.signal).toBeNull();
  }, timeout);

  test('refuses extra arguments instead of passing another ignore or option to the audit', () => {
    const audit = fakeAudit({ exit: 0 });
    const result = runCli({ PATH: audit.path, TP_WORK_ITEM: 'TP-UI-01-DEP' }, ['--ignore', 'GHSA-xxxx-xxxx-xxxx']);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('deps:audit accepts no arguments');
    expect(() => audit.argv()).toThrow();
  }, timeout);

  test('reports why the SvelteKit exception was not applied', () => {
    const audit = fakeAudit({ exit: 1 });
    const result = runCli({ PATH: audit.path, TP_WORK_ITEM: 'TP-UI-02' });

    expect(result.stderr).toContain('GHSA-3r8g-jcqq-3p5j exception not applied: no approved TP_WORK_ITEM in the local environment');
  }, timeout);
});

describe('GHSA-3r8g-jcqq-3p5j exception', () => {
  test('adds only the SvelteKit advisory for an approved local work item when every condition holds', async () => {
    const audit = fakeAudit({ exit: 0 });
    const result = await runDepsAudit({ now: beforeExpiry, env: localWorkItem(audit), root: repository() });

    expect(audit.argv()).toEqual(exceptionAudit);
    expect(result.code).toBe(0);

    // Any other advisory still fails the audit, and that status is kept.
    const blocking = fakeAudit({ exit: 1 });
    expect(await runDepsAudit({ now: beforeExpiry, env: localWorkItem(blocking), root: repository() })).toEqual({ code: 1, signal: null });
    expect(blocking.argv()).toEqual(exceptionAudit);
  }, timeout);

  test('expires at 2026-12-08T00:00:00+08:00 and stays expired afterwards', async () => {
    const env = (audit) => localWorkItem(audit);
    expect(await auditArgv({ now: new Date('2026-12-07T15:59:59.999Z'), env })).toEqual(exceptionAudit);
    expect(await auditArgv({ now: new Date('2026-12-07T16:00:00.000Z'), env })).toEqual(plainAudit);
    expect(await auditArgv({ now: new Date('2026-12-08T00:00:00.001+08:00'), env })).toEqual(plainAudit);
    expect(await auditArgv({ now: new Date('2027-01-01T00:00:00Z'), env })).toEqual(plainAudit);
  }, timeout);

  test('locally grants only the explicitly named TP-UI-01 work items', async () => {
    expect(await auditArgv({ env: (audit) => localWorkItem(audit, 'TP-UI-01') })).toEqual(exceptionAudit);
    expect(await auditArgv({ env: localWithout })).toEqual(plainAudit);
    for (const workItem of ['', 'TP-UI-02', 'tp-ui-01-dep', 'TP-UI-01-DEP ', 'TP-UI-01,TP-UI-02']) {
      expect(await auditArgv({ env: (audit) => localWorkItem(audit, workItem) })).toEqual(plainAudit);
    }
  }, timeout);

  test('in GitHub Actions grants only same-repository pull requests from the two task branches into dev', async () => {
    expect(await auditArgv({ env: githubActions() })).toEqual(exceptionAudit);
    expect(await auditArgv({ env: githubActions({ payload: pullRequest({ head: 'codex/TP-UI-01-mobile-collections' }) }) })).toEqual(
      exceptionAudit,
    );

    const denied = {
      push: githubActions({ event: 'push', payload: { repository: { full_name: repositoryName }, ref: 'refs/heads/main' } }),
      dispatch: githubActions({ event: 'workflow_dispatch', payload: { repository: { full_name: repositoryName } } }),
      pullRequestTarget: githubActions({ event: 'pull_request_target' }),
      devToMain: githubActions({ payload: pullRequest({ base: 'main', head: 'dev' }) }),
      taskBranchToMain: githubActions({ payload: pullRequest({ base: 'main' }) }),
      otherBranch: githubActions({ payload: pullRequest({ head: 'feat/OTHER-01' }) }),
      fork: githubActions({ payload: pullRequest({ headRepository: 'someone/monorepo', fork: true }) }),
      forkFlagOnly: githubActions({ payload: pullRequest({ fork: true }) }),
      envDisagreesWithPayload: githubActions({ payload: pullRequest({ head: 'feat/OTHER-01' }), extra: { GITHUB_HEAD_REF: 'feat/TP-UI-01-DEP-audit-remediation' } }),
      otherRepositoryEnv: githubActions({ extra: { GITHUB_REPOSITORY: 'someone/monorepo' } }),
      missingEventFile: githubActions({ extra: { GITHUB_EVENT_PATH: '/nonexistent/event.json' } }),
      malformedEvent: githubActions({ payload: '{"pull_request":' }),
      masqueradesAsLocal: githubActions({ event: 'push', payload: {}, extra: { TP_WORK_ITEM: 'TP-UI-01-DEP' } }),
      otherCi: (audit) => ({ PATH: audit.path, CI: 'true', TP_WORK_ITEM: 'TP-UI-01-DEP' }),
    };
    for (const [context, env] of Object.entries(denied)) {
      expect({ context, argv: await auditArgv({ env }) }).toEqual({ context, argv: plainAudit });
    }
  }, timeout);

  test('requires every locked @sveltejs/kit to be a known 2.70.x release from 2.70.3', async () => {
    const env = (audit) => localWorkItem(audit);
    const withLock = (packages) => repository({ 'bun.lock': lockfile(packages) });

    expect(await auditArgv({ env, root: withLock({ '@sveltejs/kit': kitRecord('2.70.4'), devalue: devalueRecord }) })).toEqual(
      exceptionAudit,
    );
    // Bun JSONC: trailing commas plus comment- and comma-like text inside strings.
    const tricky = '["tricky@1.0.0", "https://registry.example/a//b,}.tgz", { "bin": { "x": "/* ,] */" }, }, "sha512-z"]';
    expect(await auditArgv({ env, root: withLock({ '@sveltejs/kit': kitRecord('2.70.3'), tricky }) })).toEqual(exceptionAudit);

    const denied = {
      older: withLock({ '@sveltejs/kit': kitRecord('2.70.2') }),
      nextMinor: withLock({ '@sveltejs/kit': kitRecord('2.71.0') }),
      kit3: withLock({ '@sveltejs/kit': kitRecord('3.1.0') }),
      prerelease: withLock({ '@sveltejs/kit': kitRecord('2.70.4-next.0') }),
      nestedCopy: withLock({ '@sveltejs/kit': kitRecord('2.70.3'), 'apps/storybook/@sveltejs/kit': kitRecord('3.0.0') }),
      aliasedCopy: withLock({ '@sveltejs/kit': kitRecord('2.70.3'), 'kit-alias': kitRecord('2.69.0') }),
      noKit: withLock({ devalue: devalueRecord }),
      malformed: repository({ 'bun.lock': '{ "packages": { "@sveltejs/kit": [' }),
      missing: repository({ 'bun.lock': null }),
    };
    for (const [context, root] of Object.entries(denied)) {
      expect({ context, argv: await auditArgv({ env, root }) }).toEqual({ context, argv: plainAudit });
    }
  }, timeout);

  test('requires the expanded workspaces declaring @sveltejs/kit to be exactly apps/web and apps/storybook', async () => {
    const env = (audit) => localWorkItem(audit);
    const kit = { '@sveltejs/kit': '^2.70.3' };

    // A package.json outside the root workspaces is not a Kit consumer.
    expect(await auditArgv({ env, root: repository({ 'tools/demo/package.json': JSON.stringify({ dependencies: kit }) }) })).toEqual(
      exceptionAudit,
    );

    const denied = {
      extraConsumer: repository({ 'packages/svelte/ui/package.json': JSON.stringify({ name: 'ui', peerDependencies: kit }) }),
      newWorkspace: repository({ 'apps/admin/package.json': JSON.stringify({ name: 'admin', optionalDependencies: kit }) }),
      rootConsumer: repository({ 'package.json': JSON.stringify({ workspaces: ['apps/*', 'packages/svelte/*'], dependencies: kit }) }),
      missingConsumer: repository({ 'apps/storybook/package.json': JSON.stringify({ name: 'storybook' }) }),
      unknownPattern: repository({ 'package.json': JSON.stringify({ workspaces: ['apps/**', 'packages/svelte/*'] }) }),
      negatedPattern: repository({ 'package.json': JSON.stringify({ workspaces: ['apps/*', '!apps/web', 'packages/svelte/*'] }) }),
      noWorkspaces: repository({ 'package.json': JSON.stringify({ name: 'fixture' }) }),
      malformedManifest: repository({ 'apps/api/package.json': '{ "name": ' }),
    };
    for (const [context, root] of Object.entries(denied)) {
      expect({ context, argv: await auditArgv({ env, root }) }).toEqual({ context, argv: plainAudit });
    }
  }, timeout);

  test('requires remote functions to be absent from every svelte.config and disabled in each evaluated Kit config', async () => {
    const env = (audit) => localWorkItem(audit);

    // Dependency folders are skipped, as in scripts/package-dependencies.mjs.
    expect(
      await auditArgv({ env, root: repository({ 'node_modules/demo/svelte.config.js': 'export default { kit: { experimental: { remoteFunctions: true } } };' }) }),
    ).toEqual(exceptionAudit);

    const denied = {
      textInNonKitConfig: repository({ 'packages/svelte/ui/svelte.config.js': '// remoteFunctions: true\nexport default {};\n' }),
      textOutsideWorkspaces: repository({ 'docs/example/svelte.config.mjs': 'export default { kit: { experimental: { remoteFunctions: true } } };' }),
      importedFlag: repository({
        'apps/web/kit-options.js': 'export const experimental = { remoteFunctions: true };\n',
        'apps/web/svelte.config.js': "import { experimental } from './kit-options.js';\nexport default { kit: { experimental } };\n",
      }),
      computedFlag: repository({ 'apps/storybook/svelte.config.js': "export default { kit: { experimental: { ['remote' + 'Functions']: 1 } } };\n" }),
      missingConfig: repository({ 'apps/storybook/svelte.config.js': null }),
      unknownConfigFile: repository({ 'apps/web/svelte.config.js': null, 'apps/web/svelte.config.ts': 'export default { kit: {} };\n' }),
      secondConfigFile: repository({ 'apps/web/svelte.config.mjs': 'export default { kit: {} };\n' }),
      throwingConfig: repository({ 'apps/web/svelte.config.js': "throw new Error('broken config');\n" }),
      notAnObject: repository({ 'apps/web/svelte.config.js': 'export default 42;\n' }),
      noDefaultExport: repository({ 'apps/web/svelte.config.js': 'export const kit = {};\n' }),
    };
    for (const [context, root] of Object.entries(denied)) {
      expect({ context, argv: await auditArgv({ env, root }) }).toEqual({ context, argv: plainAudit });
    }
  }, timeout);

  test('requires no *.remote.* module anywhere under the Kit consumers', async () => {
    const env = (audit) => localWorkItem(audit);

    // Skipped dependency/build folders and non-Kit workspaces do not count.
    const ignored = repository({
      'apps/web/node_modules/demo/query.remote.js': '',
      'apps/web/.svelte-kit/output/query.remote.js': '',
      'apps/storybook/dist/query.remote.js': '',
      'packages/svelte/ui/src/query.remote.ts': '',
    });
    expect(await auditArgv({ env, root: ignored })).toEqual(exceptionAudit);

    const symlinked = repository();
    symlinkSync(join(symlinked, 'packages'), join(symlinked, 'apps/web/src/linked'));
    const unreadable = repository({ 'apps/storybook/src/private/a.ts': '' });
    chmodSync(join(unreadable, 'apps/storybook/src/private'), 0o000);

    const denied = {
      webRoute: repository({ 'apps/web/src/routes/data.remote.ts': 'export const data = 1;\n' }),
      storybookModule: repository({ 'apps/storybook/src/lib/deep/nested/form.remote.js': '' }),
      symlinked,
      ...(process.getuid?.() === 0 ? {} : { unreadable }),
    };
    for (const [context, root] of Object.entries(denied)) {
      expect({ context, argv: await auditArgv({ env, root }) }).toEqual({ context, argv: plainAudit });
    }
    chmodSync(join(unreadable, 'apps/storybook/src/private'), 0o755);
  }, timeout);
});
