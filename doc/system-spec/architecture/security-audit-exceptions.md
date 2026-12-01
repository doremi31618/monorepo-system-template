# Security Audit Exceptions

安全稽核預設阻擋所有 high／critical advisory。例外必須記錄 advisory、原因、暴露面、移除條件與複查日期；不可用 package name 或 severity 整批略過。

## `GHSA-r5fr-rjxr-66jc` — lodash `_.template` imports key injection

- 狀態：本分支修補候選已解除（2026-12-01），尚未合併 `dev`。所有 lodash 副本為 4.18.1，重新掃描沒有此公告，`deps:audit` 已移除該 `--ignore`。以下原因、暴露面與複查日期保留為歷史決策紀錄。
- 原因：截至 2026-08-31，registry 沒有高於受影響範圍 `<=4.17.23` 的 lodash release；audit 建議的 `4.17.24` 尚不可安裝。
- 暴露面：目前只由 Nest/Swagger/Vite declaration tooling 間接使用；專案沒有把使用者輸入傳入 `_.template` 的 `imports` key。
- 移除條件：lodash 發布已修補版本，或所有上游移除該相依後，立即刪除 `deps:audit` 的 `--ignore`。
- 下次複查：2026-09-30，或任何 lockfile 更新時（以較早者為準）。


2026-12-01 TP-UI-01-DEP：本分支採用相容的 lodash 4.18.1 override 並對所有副本重新解析；frozen install、graph、root check/test/build 通過，fresh audit 無 lodash 項目。現仍有 3 項其他 high，整體 audit 仍失敗。本紀錄不新增任何例外；SvelteKit 的處置方案仍待使用者確認。證據見 [TP-UI-01-DEP Task](../../project-tasks/TP-UI-01-DEP-audit-remediation.md) 與其 Spec §12。

後續（2026-12-01，方案 A 實作）：lodash 仍全為 4.18.1，fresh audit 仍無 lodash 項目，`deps:audit` 不含 lodash ignore。Nodemailer 升至 10 後只剩一項 high（`GHSA-3r8g-jcqq-3p5j`），以下條目為其限定例外。

## `GHSA-3r8g-jcqq-3p5j` — `@sveltejs/kit` remote functions `form` 解析 DoS

- 狀態：限定單一 advisory 的暫時例外，使用者於 2026-12-01 明確核准 TP-UI-01-DEP 方案 A（「好，a」）。只由 `bun run deps:audit`（[`scripts/deps-audit.mjs`](../../../scripts/deps-audit.mjs)）在下列條件**全部**成立時加上 `--ignore GHSA-3r8g-jcqq-3p5j`；否則執行原本的 `bun audit --audit-level high`。無法判定的條件一律不放行。門檻、`ci.yml` 與其他 advisory 不變。
- 原因：受影響範圍 `>=2.42.0 <=3.1.0`，第一個修補版是 Kit 3.1.1，2.x 沒有 backport；Kit 3 需要整套工具鏈遷移（方案 B），本次未核准。
- 暴露面：僅實驗性 remote functions（`form`／`query`／`command`）。由稽核機制檢查：所有 `svelte.config.*` 不含 `remoteFunctions` 字樣、`apps/web` 與 `apps/storybook` 的實際 config 執行後 `kit.experimental.remoteFunctions` 不為真、兩個 consumer 底下沒有 `*.remote.*` 檔（略過的目錄與 `scripts/package-dependencies.mjs` 相同；遇到 symlink 或讀取失敗即不放行）。
- 範圍：`bun.lock` 中所有 `@sveltejs/kit` 皆為 `>=2.70.3 <2.71.0`；宣告 Kit 的 workspace 恰為 `apps/web` 與 `apps/storybook`。GitHub Actions 只限同一 repository、base `dev`、head `feat/TP-UI-01-DEP-audit-remediation` 或 `codex/TP-UI-01-mobile-collections` 的 `pull_request`（以 event payload 驗證）；push、`workflow_dispatch`、`pull_request_target`、fork、其他分支與 `dev`→`main` 都不放行。本機只限明確設定 `TP_WORK_ITEM=TP-UI-01-DEP` 或 `TP_WORK_ITEM=TP-UI-01`，其他 CI 環境不放行。不含 `main`／Production。
- 到期：2026-12-08T00:00:00+08:00（2026-12-07T16:00:00Z），到期當下起 fail closed；延長需新的明確決策。
- 提前移除：Kit 2.x backport、升到 Kit ≥3.1.1，或 remote functions 被啟用（以較早者為準）；升級 PR 須刪除 `scripts/deps-audit.mjs` 中的例外與本條目。
- 證據：[TP-UI-01-DEP Task](../../project-tasks/TP-UI-01-DEP-audit-remediation.md) 與其 Spec §13。
