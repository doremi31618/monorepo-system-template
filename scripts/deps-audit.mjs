import { spawnSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { basename, join, relative, resolve, sep } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const auditArguments = ['audit', '--audit-level', 'high'];
const exceptionId = 'GHSA-3r8g-jcqq-3p5j';
const expiresAt = Date.parse('2026-12-08T00:00:00+08:00');
const approvedWorkItems = new Set(['TP-UI-01-DEP', 'TP-UI-01']);
const approvedHeadBranches = new Set(['feat/TP-UI-01-DEP-audit-remediation', 'codex/TP-UI-01-mobile-collections']);
const kitName = '@sveltejs/kit';
const knownKitWorkspaces = ['apps/storybook', 'apps/web'];
const dependencyFields = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
// Same skipped directories as scripts/package-dependencies.mjs.
const ignoredDirectories = new Set(['node_modules', 'dist', 'build', '.git', '.nx', '.svelte-kit', 'coverage']);
const svelteConfigPattern = /^svelte\.config\./;

class Denied extends Error {}
const deny = (reason) => {
  throw new Denied(reason);
};

function parseJson(text, description) {
  try {
    return JSON.parse(text);
  } catch {
    deny(`${description} is not valid JSON`);
  }
}

async function readText(path, description) {
  try {
    return await readFile(path, 'utf8');
  } catch {
    deny(`${description} is missing or unreadable`);
  }
}

// Inside GitHub Actions only the runner's event payload counts; TP_WORK_ITEM is ignored.
async function checkGithubActions(env) {
  if (env.GITHUB_EVENT_NAME !== 'pull_request') deny(`GitHub Actions event ${env.GITHUB_EVENT_NAME ?? '(none)'} is not pull_request`);
  const payload = parseJson(await readText(env.GITHUB_EVENT_PATH, 'GitHub Actions event payload'), 'GitHub Actions event payload');
  const pr = payload?.pull_request;
  const repository = env.GITHUB_REPOSITORY;
  if (
    !repository ||
    payload.repository?.full_name !== repository ||
    pr?.base?.repo?.full_name !== repository ||
    pr?.head?.repo?.full_name !== repository ||
    pr.head.repo.fork !== false
  ) {
    deny('pull request is not from the same repository');
  }
  if (pr.base.ref !== 'dev' || env.GITHUB_BASE_REF !== pr.base.ref) deny('pull request base is not dev');
  if (!approvedHeadBranches.has(pr.head.ref) || env.GITHUB_HEAD_REF !== pr.head.ref) {
    deny('pull request head is not an approved TP-UI-01 branch');
  }
  return `pull_request ${pr.head.ref} -> dev in ${repository}`;
}

async function checkContext(env) {
  if (env.GITHUB_ACTIONS !== undefined) return checkGithubActions(env);
  if (env.CI) deny('CI environment other than GitHub Actions');
  if (!approvedWorkItems.has(env.TP_WORK_ITEM)) deny('no approved TP_WORK_ITEM in the local environment');
  return `local TP_WORK_ITEM=${env.TP_WORK_ITEM}`;
}

// bun.lock is JSON plus trailing commas (JSONC); strings are kept verbatim.
function parseBunLock(text) {
  const keepStrings = (pattern) => (source) => source.replace(pattern, (match) => (match.startsWith('"') ? match : ''));
  const withoutComments = keepStrings(/"(?:[^"\\]|\\.)*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g)(text);
  return parseJson(keepStrings(/"(?:[^"\\]|\\.)*"|,(?=\s*[}\]])/g)(withoutComments), 'bun.lock');
}

async function checkLockedKit(root) {
  const { packages } = parseBunLock(await readText(join(root, 'bun.lock'), 'bun.lock'));
  const versions = [];
  for (const [key, record] of Object.entries(packages ?? {})) {
    const ident = Array.isArray(record) ? record[0] : undefined;
    if (typeof ident !== 'string') deny(`bun.lock record ${key} is not recognized`);
    const separator = ident.lastIndexOf('@');
    const name = ident.slice(0, separator);
    if (name !== kitName && key !== kitName && !key.endsWith(`/${kitName}`)) continue;
    if (name !== kitName) deny(`bun.lock record ${key} aliases ${kitName}`);
    versions.push(ident.slice(separator + 1));
  }
  if (versions.length === 0) deny(`bun.lock has no ${kitName} record`);
  const unknown = versions.filter((version) => {
    const patch = /^2\.70\.(\d+)$/.exec(version)?.[1];
    return patch === undefined || Number(patch) < 3;
  });
  if (unknown.length > 0) deny(`locked ${kitName} ${unknown.join(', ')} is outside >=2.70.3 <2.71.0`);
}

const declaresKit = (manifest) => dependencyFields.some((field) => Object.hasOwn(manifest?.[field] ?? {}, kitName));

async function subdirectories(directory) {
  const entries = await readdir(directory, { withFileTypes: true }).catch((error) =>
    error.code === 'ENOENT' ? [] : deny(`${directory} is unreadable`),
  );
  return entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules')
    .map((entry) => join(directory, entry.name));
}

// Expands root `workspaces` (literal and `*` segments only) and returns the Kit consumers.
async function checkKitWorkspaces(root) {
  const manifest = parseJson(await readText(join(root, 'package.json'), 'root package.json'), 'root package.json');
  const patterns = manifest?.workspaces;
  if (!Array.isArray(patterns) || patterns.length === 0) deny('root package.json has no workspaces list');
  if (declaresKit(manifest)) deny(`root package.json declares ${kitName}`);
  const directories = new Set();
  for (const pattern of patterns) {
    if (typeof pattern !== 'string' || !/^[\w.@-]+(\/([\w.@-]+|\*))*$/.test(pattern)) deny(`workspace pattern ${pattern} is not recognized`);
    let matches = [root];
    for (const segment of pattern.split('/')) {
      const next = [];
      for (const directory of matches) {
        if (segment === '*') next.push(...(await subdirectories(directory)));
        else next.push(join(directory, segment));
      }
      matches = next;
    }
    for (const directory of matches) directories.add(directory);
  }
  const consumers = [];
  for (const directory of directories) {
    const workspace = relative(root, directory).split(sep).join('/');
    let text;
    try {
      text = await readFile(join(directory, 'package.json'), 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') continue;
      deny(`${workspace}/package.json is unreadable`);
    }
    if (declaresKit(parseJson(text, `${workspace}/package.json`))) consumers.push(workspace);
  }
  consumers.sort();
  if (consumers.join() !== knownKitWorkspaces.join()) {
    deny(`${kitName} workspaces are [${consumers.join(', ')}], expected [${knownKitWorkspaces.join(', ')}]`);
  }
  return consumers;
}

const toPosix = (root, path) => relative(root, path).split(sep).join('/');

async function repositoryFiles(root, directory = root) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    deny(`${toPosix(root, directory) || '.'} is unreadable`);
  }
  const files = [];
  for (const entry of entries) {
    if (ignoredDirectories.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isSymbolicLink()) deny(`symbolic link ${toPosix(root, path)} cannot be verified`);
    if (entry.isDirectory()) files.push(...(await repositoryFiles(root, path)));
    else files.push(toPosix(root, path));
  }
  return files;
}

async function checkRemoteFunctionsDisabled(root, consumers, files) {
  for (const file of files.filter((path) => svelteConfigPattern.test(basename(path)))) {
    if ((await readText(join(root, file), file)).includes('remoteFunctions')) deny(`${file} mentions remoteFunctions`);
  }
  for (const consumer of consumers) {
    const remote = files.find((path) => path.startsWith(`${consumer}/`) && basename(path).includes('.remote.'));
    if (remote) deny(`${remote} is a SvelteKit remote functions module`);
    const configs = files.filter((path) => path.startsWith(`${consumer}/svelte.config.`) && !path.slice(consumer.length + 1).includes('/'));
    if (configs.join() !== `${consumer}/svelte.config.js`) deny(`${consumer} must have exactly svelte.config.js, found [${configs.join(', ')}]`);
    let config;
    try {
      config = (await import(pathToFileURL(join(root, configs[0])).href)).default;
    } catch {
      deny(`${configs[0]} could not be evaluated`);
    }
    if (config === null || typeof config !== 'object') deny(`${configs[0]} does not export a config object`);
    if (config.kit?.experimental?.remoteFunctions) deny(`${configs[0]} enables kit.experimental.remoteFunctions`);
  }
}

async function exceptionDecision({ now, env, root }) {
  try {
    // `!(a < b)` also rejects an invalid clock (NaN).
    if (!(now.getTime() < expiresAt)) deny('expired at 2026-12-08T00:00:00+08:00');
    const context = await checkContext(env);
    await checkLockedKit(root);
    const consumers = await checkKitWorkspaces(root);
    await checkRemoteFunctionsDisabled(root, consumers, await repositoryFiles(root));
    return { granted: true, reason: `${context}; Kit 2.70.x in [${consumers.join(', ')}] without remote functions` };
  } catch (error) {
    const reason = error instanceof Denied ? error.message : `conditions could not be evaluated (${error?.code ?? error?.name ?? 'error'})`;
    return { granted: false, reason };
  }
}

export async function runDepsAudit({ now, env, root }) {
  const { granted, reason } = await exceptionDecision({ now, env, root });
  console.error(`[deps:audit] ${exceptionId} exception ${granted ? 'applied' : 'not applied'}: ${reason}`);
  const args = granted ? [...auditArguments, '--ignore', exceptionId] : auditArguments;
  const result = spawnSync('bun', args, { env, stdio: 'inherit' });
  if (result.error) {
    console.error(`[deps:audit] could not run bun audit: ${result.error.code ?? result.error.message}`);
    return { code: 1, signal: null };
  }
  return { code: result.status ?? 1, signal: result.signal };
}

if (import.meta.main) {
  if (process.argv.length > 2) {
    console.error('[deps:audit] deps:audit accepts no arguments; the audit level and exception are fixed');
    process.exit(1);
  }
  const { code, signal } = await runDepsAudit({
    now: new Date(),
    env: process.env,
    root: resolve(import.meta.dirname, '..'),
  });
  // Re-raise the audit's terminating signal so callers see the same status.
  if (signal) process.kill(process.pid, signal);
  process.exit(code);
}
