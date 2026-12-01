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
