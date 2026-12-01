# TP-UI-01-DEP dependency audit remediation proposal

Work Item ID: TP-UI-01-DEP (related existing item: TP-UI-01 R6/R7 generic mobile collections promotion)
Status (current, 2026-12-01): **Dev-integrated dependency prerequisite — PR27 merged to dev `a090713`; real CI 46657766317 SUCCESS.** Option A (「好，a」) is implemented in dev. This is a dependency/CI-only integration; no runtime Dev App or consumer Dev UAT is claimed. Historical status lines and sections below are retained.
Actor (current): Claude Code CLI Opus implements and tests in this isolated worktree; root owns Git, PR, Lark, ops and user confirmation.
Historical status/actor at proposal time: Review / planning-only — user approval PENDING; Claude Code CLI Sonnet (docs writer only); a read-only Opus investigator wrote the feasibility report.
Branch: `feat/TP-UI-01-DEP-audit-remediation` (isolated worktree)
Base: `origin/dev` `c7783e0c3ee2912eab61acea76dc7bca3811a26a`
Current dependency PR: https://github.com/doremi31618/monorepo-system-template/pull/27 (merged dev `a090713`, CI 46657766317 SUCCESS). Related UI PR26 is merged dev `b3a8682`; the original proposal below predates both integrations.
Candidate files (first commit): this Task and the [Spec](../system-spec/TP-UI-01-DEP-audit-remediation.md) only.
Historical UI Module Catalog check at proposal time: no change, because this was planning only. The implementation check immediately below supersedes that stage.
UI Module Catalog (Option A implementation, 2026-12-01): re-reviewed [ui-module-catalog.md](../system-spec/architecture/ui-module-catalog.md) — no change, because Option A changes no UI component, story or public UI contract.
Technical Design Review: Spec [§3](../system-spec/TP-UI-01-DEP-audit-remediation.md#3-seven-part-technical-design-original-plan-actual-result-in-13) (plan) and [§13.2](../system-spec/TP-UI-01-DEP-audit-remediation.md#132-seven-part-design-actual) (actual). Approval: Option A, 2026-12-01, recorded below. 實作對照: matches the approved design; the new mechanism is the §5.1 gate only.

## Why this exists

PR26 (UI promotion) is blocked: its only check, `verify` (run 45987695821), fails at "High and critical vulnerability audit". The audit scans the whole lockfile, so a UI-only PR inherits advisories in the API, mailer, MCP, Web and Storybook dependencies. Two separate things exist and must not be conflated: (1) the repository `deps:audit` command has one existing global ignore, lodash `GHSA-r5fr-rjxr-66jc`; (2) PR25 separately had a user-approved, release-specific audit exception for its own older baseline. That PR25 waiver is not a repository ignore and does not automatically extend to PR26 (the prior PR26 Task records this); the actual package audit command contains only the old lodash ignore. The audit must pass, or the user must make a new explicit decision; it is not bypassed silently.

This is a proposed solution to that existing CI review blocker, not an implementation. The latest user "請繼續" continues the approved R7 upstream/pinned adoption (TP Dev c7 UAT accepted, as relayed by root). It does **not** grant an audit exception, nor approval of a specific major framework or mailer upgrade. No new Grill Me interview or wireframe is needed (existing TP-UI-01 gate continues), and no waiver is inferred.

## Current audit state (RED)

Counts are package/advisory entries unless stated, excluding the existing global lodash ignore `GHSA-r5fr-rjxr-66jc` (not the PR25 release-specific waiver).

| Unit | Count |
| --- | --- |
| Active blocking package/advisory entries | 36 (6 critical, 30 high) |
| Distinct advisory IDs / distinct packages | 33 / 19 |
| All severities in the raw JSON (incl. 58 moderate, 18 low, the ignored lodash) | 113 |

The earlier note of 35 / 32 is stale; the one new item is cross-spawn `GHSA-ghv9-86vm-4v8m` (critical, published 2026-12-01). Source: root fresh audit JSON, re-parsed in the feasibility report and cross-checked while writing this Task.

## Scope split

**Independent prework — no architecture approval needed** (root may implement while the decision is pending): fix 34 of the 36 findings with patch/minor/resolver refresh (Classes A–D in the Spec), and adopt compatible lodash 4.18.1 then remove the legacy lodash `--ignore` **only if** every nested lodash copy is fixed. No new exception is created automatically. On prework alone `deps:audit` should still exit non-zero with 2 findings, so the DEP PR cannot go green before the decision.

**Blocked on the user decision** (no code until approved): `@sveltejs/kit` `GHSA-3r8g-jcqq-3p5j` (no fix on the 2.x line; first fix is 3.1.1) and `nodemailer` `GHSA-v53p-9fqp-m79j` (first fix 10.0.6; installed 9.0.6). Neither major is assumed compatible.

## 使用者決策（尚未核准；本文件不代表同意）

目前 PR26 卡在安全稽核。34 個問題可用相容的小版本更新修好，不需要你決定。剩下兩個只有大版本能解：SvelteKit 要從 2 升到 3（還會連動 Vite 8、TypeScript 6、Node ≥22.17、adapter-auto 9 與 Storybook 套件），Nodemailer 要從 9 升到 10。目前查到的 SvelteKit 問題只在尚未啟用的 remote functions，本專案沒有啟用也沒有 `*.remote.*` 檔，因此是「有條件暴露」，我們不宣稱正式環境可被利用。Nodemailer 的弱點則在重設密碼寄信流程可到達。請選一個：

| | 方案 A（優先推進 UI，建議） | 方案 B（完整升級，不加例外） |
| --- | --- | --- |
| Nodemailer | 升到 `^10.1.4` | 升到 `^10.1.4` |
| SvelteKit | 維持 2.x，核准**一個**限定的單一 advisory 例外，並新增一套有範圍限制的稽核機制 | 升到 3.1.1+，連同 Vite 8、TS 6、vite-plugin-svelte 7、adapter-auto 9 等整套工具鏈 |
| 新稽核例外 | 有：只限 `GHSA-3r8g-jcqq-3p5j`，到期 2026-12-08T00:00:00+08:00 | 無 |
| 範圍 | 只含本 monorepo 相依修復、PR26 來源推進、consumer Dev 工作；不含 main／正式環境發版 | 較大；UI 推進需等整套遷移與全部測試完成 |
| 主要風險 | 例外只有 7 天，到期或功能被啟用就會 fail closed，PR 會再被擋；新稽核機制本身需要測試與審查 | 跨工具鏈遷移，相容性未驗證，可能牽動 Web／Storybook／套件建置，時程不確定 |
| 風險上限 | 不降門檻、不改 GHA workflow、不放行其他 ID、不套用到 main／其他工作項 | 不新增雲端資源、不改商業 schema／DB；若需要額外大版本則先停下提案 |

另一個選項是不核准 A 或 B：先延後 UI 推進，轉做下一個功能；此時不新增任何例外，PR26 維持被擋。請回覆 A、B 或延後；兩個方案都不含任何不在清單內的大版本升級，也不是 API 重新設計。

## Sequencing (detail in the Spec)

1. DEP baseline audit fix goes in a **separate** PR to monorepo `dev` with re-review and CI. 2. Refresh the preserved UI PR26 from that `dev`, without the unrelated local legacy `main`. 3. CI, R7 qualification, package/subtree/raw dist and normalized manifests. 4. Import of the exact merged pin into Databricks, adapters, tests, phone 320/390/430 and PC 1280/1440 parity with the approved wireframe. 5. Separate Dev deployment and user UAT. No npm publication, library `main`/Production, jobs/wheels or unrelated config edits. If a published fix is missing or needs majors/mechanisms not listed, stop that piece and propose before code; no silent pins or new ignores.

## Required checks for this docs-only change

Diff touches only the two docs; relative links resolve; no sensitive detail (credentials, URLs with secrets). Product tests, registry probes and the real audit are **not** run here. Dependency, lockfile, code, config, schema, test and workflow files are unchanged. App/package versions are recorded only after an actual build; none are promised here.

## Not claimed

User approval, code, audit/CI/Dev success, major-upgrade compatibility, production exploitability, or any release deadline. Rollback is Git-only (see Spec), not a database rollback. Root performs independent review of these docs.

## Implementation results — safe prework only (appended 2026-12-01; proposal scope above is unchanged)

Actor: Claude Code CLI Opus (dependency bugfix implementer). User decision on A/B is still **PENDING**; nothing here approves Nodemailer 10, Kit 3 or any new exception. Not committed by the implementer; root owns review, commit and PR. No CI, merge or Dev result is claimed.

Changed files: root `package.json`, `packages/nest/infra/mcp-server/package.json`, `apps/storybook/package.json`, `bun.lock`. No app, package, UI, Storybook story, workflow, threshold, schema or migration change. `@types/nodemailer` kept.

| Class | Package | Before → after | Mechanism |
| --- | --- | --- | --- |
| B | brace-expansion / fast-uri / handlebars / js-yaml / multer | 1.1.18→1.1.22 / 3.1.5→3.1.9 / 4.7.9→4.7.10 / 4.3.1→4.3.2 / 2.2.0→2.5.0 | existing root override values |
| C | body-parser (3 copies) | 1.20.4, 1.20.6 ×2 → single 1.20.9 | new root override |
| D | @modelcontextprotocol/server / node (core follows) | 2.0.0→2.3.1 / 2.0.0→2.1.1 | exact pins, same per-request factory |
| A | storybook family (5 direct + internal) | 10.5.10 → 10.6.2 | manifest floors `^10.6.2`, locked 10.6.2 |
| A | vite / zod / devalue / cross-spawn / proxy-addr / source-map-js | 7.3.6→7.3.8 / 4.5.4→4.6.7 / 5.9.2→5.9.4 / 7.0.6→7.1.2 / 2.0.7→2.0.8 / 1.2.1→1.2.2 | lock record refresh only, no manifest change |
| A | prosemirror-view nested ×4 | 1.41.6 → deduped onto existing 1.42.3 | lock record refresh; no permanent override needed |
| lodash | all 6 copies | 4.17.21 ×5 + 4.18.1 → single 4.18.1 | new root override (minor), covers exact `@nestjs/swagger` and `~` api-extractor pins |

Lock method: in Bun 1.3.14, deleting any single `bun.lock` record re-resolves the whole graph (about 700 record changes, including majors and prosemirror-view 1.44.0). That attempt was rejected and discarded. Instead, Class A records were refreshed by Bun itself through temporary exact overrides, which were then removed; Bun kept the in-range versions. The final lock differs from base in 50 records with no major version change, and `bun install --lockfile-only` is idempotent on it.

**Stopped piece — nodemailer `GHSA-2x7j-588g-ccc2`:** 9.1.0/9.1.1 fix it (`<9.1.0`) but fall into the high `GHSA-prgh-xp8r-p3m5` (`>=9.1.0 <=10.0.4`, first fix 10.0.5, published 2026-09-30), which the feasibility report did not list. Every 9.x has one of the two highs, so no compatible fix exists. The record stays at the base 9.0.6, not waived. Both are cleared only by the pending major (N1 `^10.1.4` covers 2x7j, prgh and v53p).

Audit (`bun audit` JSON parsed by advisory URL):

| | Base (c7783e0) | After prework |
| --- | --- | --- |
| Raw high/critical entries | 37 (6 critical, 31 high) | 3 (3 high) |
| All severities | 113 | 60 (45 moderate, 12 low) |
| Remaining high IDs | — | `GHSA-3r8g-jcqq-3p5j` (kit), `GHSA-v53p-9fqp-m79j` (nodemailer), `GHSA-2x7j-588g-ccc2` (nodemailer) |
| Private scoped assert (outside 3r8g/v53p) | FAIL, 35 entries | **FAIL, 1 entry** (2x7j) |
| `bun run deps:audit` | exit 1 | exit 1 (3 high) |

34 of the 35 entries outside the two pending IDs are removed, and nothing new was introduced. The full repository audit is RED until the user decides; no `--ignore` was added for any ID.

Existing lodash exception `GHSA-r5fr-rjxr-66jc`: **resolved** in this branch. A fresh audit has no lodash entry, and the old `--ignore` was removed from `deps:audit`. `security-audit-exceptions.md` is not edited here; root updates it after review.

Validation (commands and exit codes in root private logs):

| Gate | Result |
| --- | --- |
| `bun install --frozen-lockfile` | exit 0; lock unchanged |
| `deps:check`, `deps:graph:check` | exit 0 (22 workspaces) |
| UI package `bun test` / `check` / `build` | 23 pass / 0 errors 0 warnings / ok (base count; R7 tests not on this base) |
| MCP `test:unit` | 1 suite, 2 pass |
| Focused mail + auth Jest (mocks only, no SMTP) | 7 suites pass, 1 skipped; 12 pass, 1 skipped |
| Root `check` | exit 0 (web svelte-check 0 errors, 15 warnings; svelte/svelte-check unchanged) |
| Root `build` | exit 0 (chunk-size warnings only) |
| Root `test` on owned local PG16 (18/18 existing migrations already applied; none run) | exit 0: runtime-task 4, service-ui 2, API 29 suites / 56 pass / 1 skipped, browser-sdk 1, web regression pass, Storybook 10 files / 81 pass |
| Storybook static build | exit 0 (chunk-size warning only) |

Not done or not claimed: green full audit, CI, merge, Dev; MCP HTTP smoke and SSR browser/login flows beyond the existing automated suites; global TDD. Open: user A/B decision (3r8g; nodemailer major now covers 2x7j and v53p), and root review and commit.


### Root observation / pending decision (2026-12-01)

Compatible prework is a partial candidate, not a completed release. The actual safe result is 33 active baseline findings removed plus legacy lodash fixed; full audit still fails on 3 highs, zero critical. Nodemailer 9.1.1 was rejected because its new high advisory needs 10.0.5 or later; the existing A/B Nodemailer `^10.1.4` proposal already covers it. Spec §12 is the corrective observation; the original proposal commit remains available. No user answer or new exception has been inferred.

The root full-test log covers the actual Streamable HTTP integration cases named in `apps/api/src/mcp/mcp-composition.service.spec.ts`; this clarifies the implementer report's separate “MCP HTTP smoke not done” limitation. It does not claim hosted Dev or native MCP acceptance.

Lark UI milestone/backlog were updated and read back: `In Progress` / `開發中`, with Talent Pool Dev acceptance retained and upstream repair/sync explicitly unfinished. Source proposal `cbc15c1` is linked, original deliveries/dependencies/dates retained; private receipt `outputs/TP-UI-01-resume-20261201/tracking/success.json`. A/B approval question remains pending.


## Option A — explicit user approval (2026-12-01 Asia/Taipei)

User replied **「好，a」** to the concrete A/B proposal (frozen proposal `cbc15c14da26125ed25147a1c7a6728124673865`, corrected compatible checkpoint `a8ad9daf65e7711a3897e555dd8fc56a0b6f4b51`). This authorizes **Option A only**: existing compatible fixes, Nodemailer `^10.1.4` in both consumers, and the single-ID conditional audit gate in Spec §5.1 for `GHSA-3r8g-jcqq-3p5j`. Expiry remains `2026-12-08T00:00:00+08:00` (`2026-12-07T16:00:00Z`); same-repository PRs to dev from the two named task branches only, explicit work-item context locally, exact known Kit workspace/version inventory and verified remote-functions absence. Other advisories, unknown/unevaluable conditions, other branches and expired contexts are not waived. No workflow/threshold weakening, main/Production, Kit 3 migration, new resources, schema or real SMTP action is authorized.

Status now **Doing — Option A implementation**. Earlier pending/proposal sections are historical and superseded only by this explicit decision; existing checkpoint tests are not evidence for the newly authorized mechanism. Root owns Git/PR/ops/tracking, Claude Code CLI Opus owns dependency bugfix implementation and tests in this isolated worktree. Independent review and required CI remain mandatory before dev merge; consumer Dev UAT remains required before release/cleanup.


## Option A implementation results (2026-12-01, implementer; not committed)

Detail, mechanism and limitations: [Spec §13](../system-spec/TP-UI-01-DEP-audit-remediation.md#13-option-a-implementation-result-2026-12-01). The `a8ad9da` compatible checkpoint is kept as is.

Changed files: `apps/api/package.json`, `packages/nest/infra/mail/package.json` (`nodemailer` `^10.1.4`, `@types/nodemailer` kept); `bun.lock` (3 lines, nodemailer 9.0.6 → 10.6.2 only; no override); root `package.json` (`deps:audit` → `bun scripts/deps-audit.mjs`, new `deps:audit:test` run at the start of root `test`); new `scripts/deps-audit.mjs`, `scripts/deps-audit.test.mjs`, `packages/nest/infra/mail/src/mail.service.transport.spec.ts`; `security-audit-exceptions.md` (new `GHSA-3r8g-jcqq-3p5j` entry with expiry 2026-12-08T00:00:00+08:00 and early-removal conditions). No workflow, threshold, UI, schema, migration or resource change.

| Gate | Result |
| --- | --- |
| Raw audit (JSON, 2026-12-01T13:17Z) | 1 high (`GHSA-3r8g-jcqq-3p5j`), 0 critical; 46 entries total; no nodemailer or lodash entry |
| `bun run deps:audit` | default local exit 1; `TP_WORK_ITEM=TP-UI-01-DEP` or `TP-UI-01` exit 0; other item, `CI=true`, GHA push, other head, `dev`→`main` exit 1; simulated same-repo PR DEP→`dev` exit 0 |
| Gate tests | 13 pass; 10 RED→GREEN slices logged privately |
| Mail contract | 4 tests; GHSA-v53p regression RED on 9.0.6 (36–44 s), GREEN on 10.6.2 (~23 ms); envelope/MIME/reset link/`mail_logs`/failure path characterized |
| Frozen install, `deps:check`, `deps:graph:check`, focused mail+auth Jest (16 pass, 1 skipped), MCP unit (2) | pass |
| Root `check` / `build` | exit 0 / exit 0 (web 0 errors, 15 existing warnings) |
| Root `test` (root-run, owned local PG, no migration) | exit 0; API 30 suites / 60 pass / 1 skipped, Storybook 81 |
| Web SSR smoke (preview build) | 4 pages 200 |

Not done or not claimed: real-PR CI, independent review, commit/merge, browser login/OAuth/reset flows (need API+PG; root may operate), PR26 refresh, Dev UAT. The exception expires 2026-12-08T00:00:00+08:00 and then fails closed for every context.


### Root qualification / source freeze (2026-12-01)

The Opus implementation writer completed and its process exited successfully before root froze this candidate; no overlapping implementation writer remains. Root executed the complete `bun run test` on the existing owned local Postgres (no migration): exit 0, gate 13, API 30 suites / 60 passed / 1 skipped, Storybook 81, other existing suites passed. The final mail-spec import correction preceded the API phase; the writer also passed the focused suite afterward. Check/build and real allow/deny audit receipts are under `outputs/TP-UI-01-resume-20261201/option-a/` outside Git. Root's independent reviewer is separately responsible for the exact source candidate before merge. No CI, merge, upstream UI refresh, consumer pin or deployment is claimed at source freeze.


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



### Dev integration result (2026-12-01; verification record, docs only)

PR27 head `5a72000` (candidate `6488cf7` + bounded Playwright/core 1.61.1 lock refresh) passed independent review (GO for `6488cf7` and `5a72000`) and real CI 46657766317 SUCCESS on `5a72000` (complete browser install, Test, Build); it replaced the red run 46656185217. It merged to dev as `a090713a147ebd6557635c1baeb4e957af52082b` (2026-12-01T13:40Z). `git rev-parse 5a72000^{tree}` and `a090713^{tree}` are both `eef115a174506af22bdea45840c0512bc8d4b97f`: dev is tree-identical to the reviewed source. Dev was then merged without conflict into the TP-UI-01 branch (HEAD `7653628`), where gates were re-run: frozen install 0; deps check/graph 0; audit gate tests 13 pass; guarded `TP_WORK_ITEM=TP-UI-01` audit exit 0 and default audit exit 1 (single `GHSA-3r8g-jcqq-3p5j`); Storybook 87; root check/build/test 0 (API 30 suites / 60 pass / 1 skipped). The exception still expires 2026-12-08T00:00 Taipei; no new waiver or main/Production grant. Not claimed: runtime Dev App, consumer Dev UAT, library standalone Dev resource (none exists), or Production.
