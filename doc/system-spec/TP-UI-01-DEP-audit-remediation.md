# TP-UI-01-DEP dependency audit remediation (proposal)

Task: [TP-UI-01-DEP](../project-tasks/TP-UI-01-DEP-audit-remediation.md). Related: existing [TP-UI-01](../project-tasks/TP-UI-01-mobile-collections.md), upstream PR26 (merged dev). Related policy: [security audit exceptions](./architecture/security-audit-exceptions.md). CI gate: [`ci.yml`](../../.github/workflows/ci.yml) step "High and critical vulnerability audit" (`bun run deps:audit`).

Status (current, 2026-12-01): **Dev-integrated dependency prerequisite — PR27 merged to dev `a090713a147ebd6557635c1baeb4e957af52082b`, tree identical to reviewed `5a72000`, real CI 46657766317 SUCCESS.** User-approved Option A is implemented; no runtime Dev App, consumer UAT or Production is claimed. The single Kit conditional exception still expires 2026-12-08T00:00 Taipei. The original isolated-worktree/proposal status and §13 results below are historical; the linked Task records the final runner fix and dev integration.

Historical status at proposal time (kept for traceability): proposal, user approval PENDING; §1–§11 below are that plan and §12 its corrective observation.

## 1. Why UI promotion is blocked, and why this goes beyond UI

PR26 changes only UI source plus one `bun.lock` peer line, but CI's `deps:audit` (`bun audit --audit-level high --ignore GHSA-r5fr-rjxr-66jc`) audits the whole lockfile. The unchanged resolved graph already contains 36 active high/critical entries, so `verify` fails at that step and the later steps are skipped. Two different things must not be conflated:

- **Existing global lodash ignore:** the repository `deps:audit` command carries exactly one ignored ID, lodash `GHSA-r5fr-rjxr-66jc`, recorded in [security audit exceptions](./architecture/security-audit-exceptions.md). It applies to every run of the command.
- **PR25 release-specific waiver:** separately, PR25 had a user-approved, release-specific audit exception for its own older baseline. It is not a repository ignore and does not automatically extend to PR26; the prior PR26 Task records that it does not carry over, and the actual package audit command contains only the old lodash ignore.

The audit must pass, or the user must explicitly decide; it is never bypassed silently.

The advisories sit outside the UI package: `apps/api` and `packages/nest/infra/mail` (nodemailer), `packages/nest/infra/mcp-server` (MCP SDK), Nest-pinned express/multer/body-parser, `apps/web` (SvelteKit, devalue, ProseMirror) and Storybook. Remediation therefore touches the server framework, mailer and MCP layers, not only UI.

Exposure, from the feasibility report only: the SvelteKit advisory affects the experimental remote functions (`form`/`query`/`command`). No `svelte.config.*` enables `remoteFunctions` and no `*.remote.*` file exists, so exposure is **conditional**; production exploitability is not claimed. The nodemailer address-parser path is reachable through `MailService.sendResetPasswordEmail(user.email)`.

## 2. Audit baseline (current state is RED)

| Unit | Value |
| --- | --- |
| Active blocking package/advisory entries (a GHSA counted once per affected package) | 36 = 6 critical + 30 high |
| Distinct GHSA IDs | 33 (f897 under MCP node+server; f2ph, px85 under storybook+addon-vitest) |
| Distinct packages | 19 |
| Excluded by the existing global ignore (not the PR25 waiver) | 1 entry, lodash `GHSA-r5fr-rjxr-66jc` |
| All severities in the raw JSON | 113 = 6 critical, 31 high, 58 moderate, 18 low |

Source: root fresh audit JSON (outside Git), parsed by advisory URL. The earlier 35 / 32 differs by one new critical, cross-spawn `GHSA-ghv9-86vm-4v8m` (published 2026-12-01; the locked 7.0.6 is unchanged). A newer count is accepted only if the difference is explained. 調查時的分類預估（歷史）：A 15 / 13 IDs, B 14 / 14, C 1 / 1, D 4 / 3, E 2 / 2 (sum 36 / 33)。實測後 Nodemailer 9.1.1 被棄用，修補候選尚餘 3 項，見 §12。

## 3. Seven-part technical design (original plan; actual result in §13)

| Item | Classification (沿用／修改／新增／不涉及) | Plan | Status |
| --- | --- | --- | --- |
| Backend API | 沿用 | Existing API, Web SSR, login, OAuth, CMS, MCP and mail contracts are preserved: same routes, DTOs, responses, auth and permission behavior. | planned |
| Table/schema | 不涉及 | No business schema or DB change. Existing test migrations run only on a disposable local Postgres. No Dev/Prod DB migration; if one appears necessary, stop and rescope before any DDL. | planned |
| Backend/shared mechanism | 修改; Option A also 新增 (pending) | Prework (修改): dependency versions change under shared mechanisms, which keep their security defaults (MCP error handling, multer limits, body-parser, mail address parsing); each is reviewed after the bump. **Option A 新增** a new conditional CI audit guard (§5.1) around `deps:audit`. **Option B 修改** the toolchain (Kit 3 / Vite 8 / TS 6 set in §5). Both are pending a concrete user approval and are not implemented. No related runtime cache, state or new service in any option. | planned; A/B pending user approval |
| Resources | 不涉及 | No new cloud resources, paid services, grants or Jobs. No new or changed credentials. No real SMTP; mail checks use a local mock/synthetic SMTP only, after approval and test design. | planned |
| Frontend UX | 沿用 | Approved R7 and current business UI are preserved. No UI-change approval is requested unless a visible change is found; then stop and ask. | planned |
| UI components | 沿用 | Existing components and public APIs unchanged; no redesign. | planned |
| Frontend mechanism | 修改 (dependency rebuild only) | SPA/SSR behavior, UX, API and client protocol contracts are preserved; no new client state or storage. Build output is **not** byte-identical: changed dependencies produce rebuilt artifacts with new hashes, which are rebuilt and verified by the gates in §8. Under Option B the build toolchain itself changes (pending approval). | planned |

No new resources or tables are promised. Compatibility of the two majors is **unverified**: nothing here claims drop-in or no-impact.

## 4. Dependency target matrix

Classes: **A** lock refresh only (existing range allows the fix); **B** raise an existing root `overrides` value; **C** add one root override; **D** minor bump of an exact-pinned direct dependency; **E** major only. "Advisory first patched" is the literal advisory value. "Verified target" is the same-major release the feasibility report found on npm on 2026-12-01 (a backport where the advisory range spans lines); the patched build is not assumed to be what the audit tool prints.

| Package (installed) → target | Class | Advisory first patched (literal) | Verified target note |
| --- | --- | --- | --- |
| `@modelcontextprotocol/server` 2.0.0 → 2.3.1 | D | jm63, 46jr 2.3.0; f897 2.1.0 | exact pin; 2.4.0 deliberately avoided |
| `@modelcontextprotocol/node` 2.0.0 → 2.1.1 | D | f897 2.1.0 | peer server ^2.3.0; 2.1.2 would force server ^2.4.0 |
| `storybook` + `@storybook/addon-vitest` 10.5.10 → ≥10.6.2 | A | f2ph (critical), px85 10.6.2 | whole 5-package SB family moves together in 10.x |
| `vite` 7.3.6 → 7.3.8 | A | 587h 7.3.7 | lock only; not 8.x |
| `zod` 4.5.4 → 4.6.7 | A | mrhx 4.6.6 | |
| `devalue` 5.9.2 → 5.9.4 | A | r9w8, j22f, mcm9, x5rw 5.9.3 | not 6.x |
| `cross-spawn` 7.0.6 → 7.1.2 | A | ghv9 (critical) 7.1.0 | 7.x tag; not 8.0.0 |
| `proxy-addr` 2.0.7 → 2.0.8 | A | jqcg (critical) 2.0.8 | |
| `source-map-js` 1.2.1 → 1.3.0 under `^1.2.1` | A | 68fv 1.2.2 | |
| `prosemirror-view` nested 1.41.6 → dedupe onto hoisted 1.42.3 | A | c8x8 1.42.3 | must not reach ≥1.42.9: needs prosemirror-model ^1.25.12, root pins 1.25.11 |
| `nodemailer` 9.0.6 → 9.1.1（已棄用此候選，保留 9.0.6 待 N1） | 原估 A，實測改列 E | 2x7j 9.1.0 | 9.1.1 會引入 prgh（修正需 ≥10.0.5）；見 §12 |
| `brace-expansion` override 1.1.18 → 1.1.22 | B | 6j4f 1.1.19; qhr7 1.1.20 | maintenance-v1 line |
| `fast-uri` override 3.1.5 → 3.1.9 | B | 5jgf, f65p, fph4, jqff 3.1.6; qw65 3.1.7 | |
| `handlebars` override 4.7.9 → 4.7.10 | B | p8wg, 8r5x (critical) 4.7.10 | test-only consumer (ts-jest) |
| `js-yaml` override 4.3.1 → 4.3.2 | B | 2883 4.3.2 | v4-legacy tag; not 5.x |
| `multer` override 2.2.0 → 2.5.0 | B | wc9g, qfvm, 535w 2.3.0; q7qp 2.5.0 | |
| `body-parser` add override 1.20.9 | C | 27r3 1.20.9 | Nest 10 pins 1.20.4 exactly; a Nest major is not approved |
| `nodemailer` ^9.0.6 → ^10.1.4 | E | v53p 10.0.6 | minimum 10.0.6; ^10.1.4 also clears listed moderates; keep `@types/nodemailer` |
| `@sveltejs/kit` 2.70.3 → 3.1.1+ | E | 3r8g 3.1.1 only (vulnerable `>=2.42.0 <=3.1.0`) | `version-2` tag 2.70.4 lacks the fix; no 2.x backport |

Prework also covers lodash (§6). The `nodemailer` and `kit` rows are the only ones that need a decision. Full exact steps from the report were derived at `3d0d110`; the implementer re-derives them on `c7783e0` and stops if a removed lock entry does not re-resolve as expected.

## 5. Options

**A — recommended for UI priority.** Safe prework (Classes A–D, 34 findings), `nodemailer` `^10.1.4` in `apps/api` and `packages/nest/infra/mail`, and **one** SvelteKit exception under the gate in §5.1. Larger majors are not touched. Expected `deps:audit` outcome (report, assuming no new advisory): 1 finding without the gate (`3r8g`), 0 with it.

**B.** Complete Kit 3 / Vite 8 / TypeScript 6 / vite-plugin-svelte 7 / adapter-auto 9 / addon-svelte-csf 5.1.x migration plus `nodemailer` 10 and the prework, with **no** new exception. Kit 3.1.1 needs Vite `^8.0.12`, TypeScript `^6`, vite-plugin-svelte `^7`, Svelte `^5.57.1`, Node `>=22.17`. Larger scope; UI promotion waits, and every test below is still required. If any step needs another major or mechanism not listed, stop and propose first.

### 5.1 Bounded exception gate (approved with A; implemented as described in §13)

A global new `--ignore` is not proposed. Instead `deps:audit` calls a small gate script (root picks the lightest implementation, no wider grant). `ci.yml`, the `--audit-level high` threshold and other IDs are unchanged. The gate only decides whether to add exactly one flag, `--ignore GHSA-3r8g-jcqq-3p5j`; otherwise it runs the plain audit, which fails. **Any unmet or unevaluable condition fails closed.**

1. Time: now is before `2026-12-08T00:00:00+08:00` (= 2026-12-07T16:00:00Z).
2. Version: every resolved `@sveltejs/kit` in `bun.lock` is within the known `>=2.70.3 <2.71.0`; any other version, including 3.0.x/3.1.0 or a new 2.x, is unrecognized.
3. Inventory: expanding root `workspaces`, the set of workspaces declaring `@sveltejs/kit` must equal `{apps/web, apps/storybook}` exactly. A new or missing Kit consumer fails.
4. Feature absence: every `svelte.config.*` in the repo (four today) is text-scanned for `remoteFunctions`, and each Kit workspace's config is also evaluated to confirm `kit.experimental.remoteFunctions` is not truthy (covers configs importing other modules). Each Kit workspace is also scanned recursively for any `*.remote.*` file, skipping the same directories as `scripts/package-dependencies.mjs`. Enabling the feature must fail.
5. Scope: in GitHub Actions the exception applies only to `pull_request` events from the same repository with base `dev` and head branch `feat/TP-UI-01-DEP-audit-remediation` or `codex/TP-UI-01-mobile-collections`. Push to `main`, `workflow_dispatch`, a PR from `dev` to `main`, forks and any other work-item branch get no exception. A PR number may be added as hardening only after root fills the real number (PR26 is known; the DEP PR number is not guessed). Locally the gate applies only when a work-item variable explicitly names `TP-UI-01-DEP` or `TP-UI-01`; default is no exception.
6. Single ID: only the one allowlisted ID is ever passed. The lodash ignore is handled separately (§6).

Early removal: Kit 2.x backport, a Kit 3 fix landing (≥3.1.1), or the feature being enabled; the Kit upgrade PR deletes the allowlist entry. Gate tests use explicit injected context (clock, env, workspace inventory, file tree), never a global auto-allow. Draft entry for `security-audit-exceptions.md` (to be added only after approval, in that file's format):

> `GHSA-3r8g-jcqq-3p5j` — `@sveltejs/kit` remote form 線性解析。狀態：限定單一 advisory 的暫時例外。暴露面：僅實驗性 remote functions；`remoteFunctions` 未啟用且無 `*.remote.*` 檔（由稽核機制檢查）。範圍：只限本 monorepo 相依修復、PR26 來源推進與 consumer Dev 工作，不含 main／Production。移除條件：2.x backport、Kit ≥3.1.1，或功能被啟用（以較早者為準）。到期：2026-12-08T00:00:00+08:00，逾期 fail closed。

## 6. Lodash legacy ignore

The exception's removal condition (a patched release) is now met in principle: 4.18.0/4.18.1 exist and the 2026-09-30 review date has passed. Exact and tilde pins (`@nestjs/swagger`, `@microsoft/api-extractor`, `~4.17.15`) still hold vulnerable 4.17.21 copies. Prework tries a compatible 4.18.1 for every nested copy (lock refresh, or a root override as for multer; compatibility of the pinned consumers is unverified until the gates run). It removes the `--ignore GHSA-r5fr-rjxr-66jc` flag and the entry in `security-audit-exceptions.md` **only** when a fresh audit shows no lodash entry. If any copy cannot be fixed compatibly, keep the existing ignore unchanged, stop and report. No new waiver is created.

## 7. Sequencing

0. Baseline on `c7783e0`: read and record the actual root baseline commands and counts. The parent UI counts (33 package tests, 87 Storybook) are historical results from `3d0d110`, which has R7 tests this base lacks; they are re-run after the fixed `dev` is merged into PR26, not claimed here.
1. DEP baseline audit fix in a **separate** PR to monorepo `dev`, with independent re-review and CI. On prework alone CI stays RED (2 findings) until A or B lands.
2. Refresh preserved UI PR26 from that `dev`, without the unrelated local legacy `main` (local-only, never merged).
3. CI, R7 qualification, package/subtree/raw dist and normalized manifests.
4. Exact merged pin imported into Databricks, adapters, tests, phone 320/390/430 and PC 1280/1440 parity against the approved wireframe.
5. Separate Dev deployment and user UAT.

No npm publication, library `main`/Production, jobs/wheels or unrelated config edits. If a published fix is unavailable or needs majors/mechanisms not listed, stop the affected piece and propose before code; no silent pins or new ignores.

## 8. Verification plan (future implementation)

Each gate uses actual commands and counts recorded at run time.

- Install: `bun install --frozen-lockfile`; lock diff limited to intended entries; resolved-graph grep for the matrix packages (e.g. only `prosemirror-view@1.42.3`).
- `deps:check`, `deps:graph:check`, then the audit: JSON high/critical excluding the allowlist; expect exit 0 for A (with gate) or B.
- Root `check`, `build`, `test`; API suites on a disposable local Postgres with the existing test migrations only (credentials not printed).
- Web SSR with browser, login/OAuth flows, CMS; Storybook run; public UI package tests/check/build.
- MCP smoke over the existing HTTP service, including an error path, to review the error security default after the bump (the report says new options are opt-in and stay off).
- Mail contract on a local mock/synthetic SMTP: reset-password message shape and recipients with `nodemailer` 10; type check with `@types/nodemailer` kept next to bundled declarations.
- For A, gate unit tests (RED first): expiry boundary, each fail-closed case in §5.1, other IDs not ignored, main/other branches/fork, local without work item.
- Independent read-only review before root merges.

## 9. Risks and rollback

- Peer/toolchain conflicts: Kit 3 needs a cross-cutting toolchain set (B); the Storybook family must move together; `prosemirror-view` must not exceed 1.42.x.
- SSR/auth/mail behavior: nodemailer 10 documents Node ≥20 as its only breaking item (repo needs ≥22.12), but it also ships its own types and an `exports` map; unverified until the mail contract test passes.
- MCP: confirm no change in error exposure, auth or per-request server construction.
- Root test baseline: `c7783e0` has not been re-run for this item; a pre-existing failure must be recorded, not hidden.
- Option A's exception is short (7 days); expiry re-blocks PRs, and extending it needs a new explicit decision. The gate is a new audit mechanism and needs its own review.
- Rollback: before any deployment, revert the dependency commits (manifests and `bun.lock`) to the pre-upgrade Git state. No database change exists, so there is no DB rollback.

## 10. References (from the feasibility report; local report files are outside Git and temporary)

- Advisories: `https://github.com/advisories/<GHSA-ID>` for each ID in §4 (the URL form used by the audit JSON), e.g. `GHSA-3r8g-jcqq-3p5j`, `GHSA-v53p-9fqp-m79j`, `GHSA-ghv9-86vm-4v8m`.
- Registry: `https://www.npmjs.com/package/<name>` for each package; versions checked on 2026-12-01.
- Release evidence as read by the report: `@sveltejs/kit` 2.70.4 notes and commit `d593e7e` (first in 3.1.1); `nodemailer` 10.0.0 notes; MCP SDK 2.0.0 GA (2026-07-27), 2.3.0 upgrade notes, 2.1.1 and 2.3.1 type declarations.

## 11. Acceptance

**This plan (docs only):** diff limited to the two docs; relative links resolve; no sensitive detail; no product test or registry probe run; counts in §2 match the audit JSON.

**Future implementation (not done, not claimed):** all gates in §8 pass for the chosen option with recorded commands and counts; audit exit 0 without any exception beyond the user-approved one; lodash ignore removed or kept with reason; UI Module Catalog reviewed if public contracts are affected; independent review GO; user approval of A or B recorded by root. App/package versions are recorded only after an actual build.


## 12. Compatible-prework observation (2026-12-01, no A/B approval inferred)

This addendum corrects a feasibility estimate. The A/B decision scope and the proposed Nodemailer `^10.1.4` target are unchanged. The original user-review proposal is retained at commit `cbc15c14da26125ed25147a1c7a6728124673865`; the independent design review approved presenting options, not their implementation.

- Actual compatible candidate removes **33 of 36 active baseline findings**, plus fixes the separately ignored lodash issue. Fresh full audit is still **FAIL: 3 high, 0 critical** (`GHSA-2x7j-588g-ccc2`, `GHSA-v53p-9fqp-m79j`, `GHSA-3r8g-jcqq-3p5j`). No new high/critical remains in the candidate.
- The attempted Nodemailer 9.1.1 resolves `2x7j` but introduces [GHSA-prgh-xp8r-p3m5](https://github.com/advisories/GHSA-prgh-xp8r-p3m5), affected `>=9.1.0 <=10.0.4`, patched in 10.0.5. That candidate was rejected and 9.0.6 restored. Both proposed options already include Nodemailer `^10.1.4`, which also covers this finding. There is no additional major upgrade or exception request.
- The private scoped assertion did **not** reach GREEN: one finding (`2x7j`) remains outside its original pending-pair expectation. It is evidence of the changed estimate, not a CI pass or an ignore rule. No audit threshold or new allowlist was added.
- All lodash copies resolve to 4.18.1 and no lodash advisory appears in the fresh audit; the legacy ignore flag was removed. The existing exception document records the resolution while preserving its history.
- Frozen install, dependency boundaries/graph, UI package 23 tests and check/build, MCP package 2 tests, focused mail/auth 12 passed / 1 skipped, root check/build/test and Storybook static build passed locally. The root suite includes real Streamable HTTP initialize, tool list/call, authorization-denial, invalid-params and redaction tests in `apps/api/src/mcp/mcp-composition.service.spec.ts`; it is not a Dev/native-client qualification. Web reports 15 existing warnings, 0 errors. Full CI, independent implementation review, merge, pin import and deployment remain unclaimed here.

Private receipts: `outputs/TP-UI-01-resume-20261201/safe-implementation/` (raw before/after audit, rejected lock and package candidate, per-command results). No schema, cloud, main, Production or real SMTP action occurred.


## Option A — explicit user approval (2026-12-01 Asia/Taipei)

User replied **「好，a」** to the concrete A/B proposal (frozen proposal `cbc15c14da26125ed25147a1c7a6728124673865`, corrected compatible checkpoint `a8ad9daf65e7711a3897e555dd8fc56a0b6f4b51`). This authorizes **Option A only**: existing compatible fixes, Nodemailer `^10.1.4` in both consumers, and the single-ID conditional audit gate in Spec §5.1 for `GHSA-3r8g-jcqq-3p5j`. Expiry remains `2026-12-08T00:00:00+08:00` (`2026-12-07T16:00:00Z`); same-repository PRs to dev from the two named task branches only, explicit work-item context locally, exact known Kit workspace/version inventory and verified remote-functions absence. Other advisories, unknown/unevaluable conditions, other branches and expired contexts are not waived. No workflow/threshold weakening, main/Production, Kit 3 migration, new resources, schema or real SMTP action is authorized.

Status now **Doing — Option A implementation**. Earlier pending/proposal sections are historical and superseded only by this explicit decision; existing checkpoint tests are not evidence for the newly authorized mechanism. Root owns Git/PR/ops/tracking, Claude Code CLI Opus owns dependency bugfix implementation and tests in this isolated worktree. Independent review and required CI remain mandatory before dev merge; consumer Dev UAT remains required before release/cleanup.


## 13. Option A implementation result (2026-12-01)

Actor: Claude Code CLI Opus (dependency bugfix implementer), isolated worktree. Root owns Git, PR, CI, Lark and ops. Nothing is committed by the implementer. Scope equals the approval: Nodemailer `^10.1.4` in both consumers plus the §5.1 gate for `GHSA-3r8g-jcqq-3p5j`; the `a8ad9da` compatible checkpoint is kept unchanged.

### 13.1 Changed files

| File | Change |
| --- | --- |
| `apps/api/package.json`, `packages/nest/infra/mail/package.json` | `nodemailer` `^9.0.6` → `^10.1.4`; `@types/nodemailer` `^8.0.1` kept |
| `bun.lock` | 3 lines: the two workspace ranges and the `nodemailer` record 9.0.6 → 10.6.2 (latest within `^10.1.4`). No other record changed and no temporary override was needed |
| `package.json` | `deps:audit` → `bun scripts/deps-audit.mjs`; new `deps:audit:test`; root `test` runs `deps:audit:test` first, so the existing CI "Test" step covers the gate. `ci.yml` is unchanged |
| `scripts/deps-audit.mjs` (new) | Conditional gate, Node/Bun built-ins only |
| `scripts/deps-audit.test.mjs` (new) | 13 gate tests (`bun test`) |
| `packages/nest/infra/mail/src/mail.service.transport.spec.ts` (new) | 4 MailService contract tests with real nodemailer message composition |
| `doc/system-spec/architecture/security-audit-exceptions.md` | New `GHSA-3r8g-jcqq-3p5j` entry with expiry, scope and early removal; dated lodash follow-up line; lodash history unchanged |

### 13.2 Seven-part design, actual

| 範圍／項目 | 沿用／修改／新增／不涉及 | 現況與本次結果 | 理由與影響 | 待核准項目 |
| --- | --- | --- | --- | --- |
| Backend API | 沿用 | Routes, DTOs, auth and errors are unchanged. The password-reset request still calls `MailService.sendResetPasswordEmail(user.email, resetLink)`, and send failures are still logged and swallowed in `AuthService`. | Only the mailer version changed. | 無 |
| Table/schema | 不涉及（沿用 `mail_logs` 寫入） | No DDL or migration. `MailService` still writes one `mail_logs` row per attempt (`sent`/`failed`). Root ran the API suite on the owned local test DB with no migration. | No schema need. | 無 |
| Backend/shared mechanism | 修改 + 新增 | 修改: Nodemailer 10 inside `MailService` with the same SMTP options (`host`, `port`, `secure: true`, `auth`). 新增: the `deps:audit` gate (§13.3). No cache, queue, retry or new service. | Clears `GHSA-v53p`, `GHSA-2x7j` and `GHSA-prgh`. The gate is the approved single-ID mechanism. | 已核准（方案 A） |
| Resources | 不涉及 | No cloud resource, credential, Job or paid service. No real SMTP. | — | 無 |
| Frontend UX | 沿用 | No UI source change. | — | 無 |
| UI components | 沿用 | [UI Module Catalog](./architecture/ui-module-catalog.md) reviewed: no change, because no component or public UI contract changed in Option A. | — | 無 |
| Frontend mechanism | 沿用 | No web dependency changed in this step; the web build is rebuilt and passes. Prework dependency changes remain as in §12. | — | 無 |

### 13.3 Gate mechanism (`scripts/deps-audit.mjs`)

`bun run deps:audit` takes no arguments; extra arguments exit 1 without running the audit. The gate evaluates its conditions in order and stops at the first that is unmet. It prints one stderr line, `[deps:audit] GHSA-3r8g-jcqq-3p5j exception applied|not applied: <reason>`; the reason holds no secrets, only the validated work item, branch and repository names. It then spawns `bun audit --audit-level high`, plus `--ignore GHSA-3r8g-jcqq-3p5j` only when every condition holds. stdout/stderr are inherited unchanged, the exit status is passed through, a terminating signal is re-raised, and a spawn failure exits 1. Any exception during evaluation counts as a denial.

1. Clock before `2026-12-08T00:00:00+08:00`; an invalid clock is denied.
2. Context. If `GITHUB_ACTIONS` is set, only `GITHUB_EVENT_NAME=pull_request` qualifies. The event payload must parse and show the same `full_name` for `repository`, base and head; `head.repo.fork === false`; base `dev`; head one of the two task branches; and `GITHUB_BASE_REF`/`GITHUB_HEAD_REF` must agree. `TP_WORK_ITEM` is ignored there. Any other non-empty `CI` is denied. Locally, `TP_WORK_ITEM` must be exactly `TP-UI-01-DEP` or `TP-UI-01`.
3. Every `@sveltejs/kit` record in `bun.lock` (Bun JSONC: trailing commas and comments outside strings removed) is `2.70.x` with x ≥ 3. Aliased or missing records and unparsable locks are denied.
4. Root `workspaces` is expanded (literal and `*` segments only; any other pattern is denied), and the workspaces declaring Kit in any dependency field must be exactly `apps/storybook` and `apps/web`. The root manifest must not declare Kit, and an unreadable manifest is denied.
5. The repository is walked with the `scripts/package-dependencies.mjs` skip set. Any symlink or unreadable directory is denied. Every `svelte.config.*` must not contain `remoteFunctions`. Each Kit consumer must have exactly `svelte.config.js`, which is imported; its default export must be an object without a truthy `kit.experimental.remoteFunctions`. Each Kit consumer must contain no `*.remote.*` file.

Tests inject clock, env and a fixture repository through the exported `runDepsAudit({ now, env, root })`. The CLI always uses the real clock, `process.env` and the repository root; it has no bypass knob besides the approved local `TP_WORK_ITEM`.

### 13.4 Verification (private logs under `outputs/TP-UI-01-resume-20261201/option-a/`)

| Gate | Result |
| --- | --- |
| Mail TDD | RED on 9.0.6: the pathological-recipient test took 36–44 s (bound 2 s). GREEN on 10.6.2: about 23 ms with no envelope recipient. Envelope/MIME/link/`mail_logs` and transport-failure tests are characterization tests and pass on both versions. |
| Gate TDD | 10 RED→GREEN slices (`red-green/gate-*`); 13 tests pass. Fail-open bugs that RED exposed and that are now fixed: a signal-killed or unstartable audit exited 0. |
| Type compatibility | `nodemailer` resolves to its bundled 10.6.2 declarations; `@types/nodemailer` is still present; the mail package builds. |
| `bun install --frozen-lockfile`, `deps:check`, `deps:graph:check` | exit 0 |
| Focused mail + auth Jest | 8 suites pass, 1 skipped (existing opt-in SMTP test); 16 pass, 1 skipped |
| MCP `test:unit` | 2 pass |
| Root `check` / `build` | exit 0 / exit 0; web svelte-check 0 errors, 15 existing warnings |
| Root `test` (run by root on its owned local PG, no migration) | exit 0: gate 13, runtime-task 4, service-ui 2, API 30 suites / 60 pass / 1 skipped (includes `mcp-composition.service.spec.ts` Streamable HTTP cases and the new mail spec), browser-sdk 1, web regression, Storybook 10 files / 81 |
| Raw `bun audit --json` (2026-12-01T13:17Z) | 46 entries: **1 high** (`GHSA-3r8g-jcqq-3p5j`), 0 critical, 33 moderate, 12 low; no nodemailer or lodash entry. Checkpoint `a8ad9da` had 3 high, 45 moderate, 12 low |
| Raw `bun audit --audit-level high` | exit 1 (1 high) |
| `bun run deps:audit`, real repo | default local exit 1; `TP_WORK_ITEM=TP-UI-01-DEP` exit 0; `TP_WORK_ITEM=TP-UI-01` exit 0; `TP-UI-02` exit 1; `CI=true` exit 1; GHA push exit 1; simulated GHA PR from the DEP branch to `dev` exit 0; other head exit 1; `dev`→`main` exit 1 |
| Web SSR smoke (`vite preview`, no secrets) | `/`, `/auth/login`, `/auth/forgot-password`, `/blog` return 200 with SvelteKit SSR markup |

### 13.5 Limitations and open items

- Not done or not claimed: required CI on the real PR, independent implementation review, merge, PR26 refresh and Dev UAT. GHA behavior is verified with synthetic payloads only.
- Browser login/OAuth/reset flows were not exercised. They need the API plus Postgres; root can run them.
- Mail tests replace only the SMTP socket with a nodemailer custom transport. No TLS/SMTP handshake or real delivery is exercised, by design.
- Gate unit tests use a fake `bun` executable on `PATH` to observe argv and exit. Real `bun audit --ignore` semantics are evidenced by the real-repo runs above, not by unit tests.
- A non-empty `CI` variable, or any symlink in the repository outside the skipped directories, disables the exception locally (fail closed).
- The PR number is not part of the condition; root may add it as hardening once the DEP PR exists.
- From 2026-12-08T00:00:00+08:00, `deps:audit` fails on `GHSA-3r8g-jcqq-3p5j` again for every context until Kit ≥3.1.1 lands or the user decides again.


### Compatible CI runner repair (2026-12-01; before implementation)

PR27 run46656185217 on frozen6488cf7 passed dependency install, test migration, boundaries, graph, conditional audit and Check. It failed only at Playwright Chromium installation: ubuntu-latest resolves Ubuntu26.04 and locked Playwright1.57.0 has no support for ubuntu26.04-x64; Test and Build were skipped. Official Playwright v1.61 release notes introduce Ubuntu26.04 support (https://github.com/microsoft/playwright/releases/tag/v1.61.0); v1.61.1 fixes follow-up regressions and remains within existing ^1.56.1 ranges.

Planned correction is a bounded compatible lock refresh of playwright/playwright-core1.57.0 to1.61.1 only; no new major, manifest range, workflow, audit policy, UI, schema or resource change. This is a test-runner compatibility correction within the existing remediation responsibility, not Option B. Preserve the failing actual CI as RED, then require frozen install, unchanged dependency boundaries/graph/audit behavior, affected Storybook browser suite and required real CI on the corrected source. Full prior local tests remain historical, not a claim that failed CI passed. Root's supplemental CUA local synthetic login/forgot/reset-form observations are outside Git under option-a/browser-smoke/result.json; external OAuth and real mail remain unverified.


### Compatible CI runner repair — result (2026-12-01, implementer; not committed)

Actual delta: `bun.lock` 4 lines only — `playwright` and `playwright-core` 1.57.0 → 1.61.1 (integrity `sha512-DWnY5o3Y…` / `sha512-h7Qlt6m4…`). Applied with temporary exact root `overrides` (`playwright`/`playwright-core` `1.61.1`) and `bun install`, then the overrides were removed and `bun install` re-run; the lock kept 1.61.1 and the override block returned to its 6488 content. No lock lines deleted, no whole-graph re-resolve, no manifest/range, workflow, audit gate, source or test change. No new test was added: a test pinning the locked version would only mirror the lock; the real runner/browser run is the behavioral evidence.

RED: actual CI run46656185217 (`Cannot install dependencies for ubuntu26.04-x64 with Playwright 1.57.0!`). Local 1.57.0 `PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu26.04-x64 playwright install --dry-run chromium` lists no download URL (ubuntu24.04 does); `install-deps` is a no-op on macOS, so the apt step itself was not reproducible locally. GREEN: same dry-run on 1.61.1 resolves Chrome for Testing 149.0.7827.55 (chromium v1228) linux64 URLs.

| Gate | Result |
| --- | --- |
| `bun install --frozen-lockfile` (after override removal) | exit 0, no changes, no lock drift |
| `deps:check`, `deps:graph:check` | exit 0 (22 workspaces) |
| `deps:audit:test` | 13 pass |
| Raw `bun audit --json` | 46 entries (12 low, 33 moderate, 1 high `GHSA-3r8g-jcqq-3p5j`); identical ID set to the 6488 receipt; no playwright entry |
| `TP_WORK_ITEM=TP-UI-01-DEP bun run deps:audit` / default local | exit 0 / exit 1 (unchanged behavior) |
| `bunx playwright install chromium` (local, chromium-1228) | exit 0 |
| Storybook browser suite | 10 files / 81 pass |
| Web Chromium regression (`@platform/web test`) | pass |
| Root `check` | exit 0 (web 0 errors, 15 existing warnings) |

Not rerun: root `build` and API/full `test` (only the test-runner lock changed; required CI runs the full suite). Receipts: `outputs/TP-UI-01-resume-20261201/option-a/runner-fix/` outside Git; root's supplemental browser observations remain at `option-a/browser-smoke/result.json`. Not claimed: CI on the corrected source, Ubuntu 26.04 `--with-deps` success, review, commit, merge or deployment.


### 13.6 Dev integration (2026-12-01)
PR27 merged to dev `a090713` after review and real CI 46657766317 SUCCESS on `5a72000`; the two trees are identical (`eef115a1…`). Merged into the TP-UI-01 branch without conflict and re-verified there (frozen install, deps check/graph, 13 gate tests, guarded audit 0 / default 1, Storybook 87, root check/build/test 0). Dependency prerequisite only; no runtime Dev App or consumer UAT is claimed.
