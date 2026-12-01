# TP-UI-01-DEP dependency audit remediation proposal

Work Item ID: TP-UI-01-DEP (related existing item: TP-UI-01 R6/R7 generic mobile collections promotion)
Status: Review / planning-only — user approval PENDING. No implementation, no audit exception, nothing below is marked passed.
Actor: Claude Code CLI Sonnet (docs writer only). Root owns Git, Lark, ops and user confirmation; a read-only Opus investigator wrote the feasibility report.
Branch: `feat/TP-UI-01-DEP-audit-remediation` (isolated worktree)
Base: `origin/dev` `c7783e0c3ee2912eab61acea76dc7bca3811a26a`
Related PR: https://github.com/doremi31618/monorepo-system-template/pull/26 (TP-UI-01, `codex/TP-UI-01-mobile-collections`, head `3d0d110`, base `dev`, OPEN). No new PR for this item yet.
Candidate files (first commit): this Task and the [Spec](../system-spec/TP-UI-01-DEP-audit-remediation.md) only.
UI Module Catalog: reviewed — no change, because this is planning only and no code or UI exists. Review it again after the dependency implementation if any public contract is affected.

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
