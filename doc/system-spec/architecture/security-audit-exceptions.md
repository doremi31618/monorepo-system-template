# Security Audit Exceptions

安全稽核預設阻擋所有 high／critical advisory。例外必須記錄 advisory、原因、暴露面、移除條件與複查日期；不可用 package name 或 severity 整批略過。

## `GHSA-r5fr-rjxr-66jc` — lodash `_.template` imports key injection

- 狀態：本分支修補候選已解除（2026-12-01），尚未合併 `dev`。所有 lodash 副本為 4.18.1，重新掃描沒有此公告，`deps:audit` 已移除該 `--ignore`。以下原因、暴露面與複查日期保留為歷史決策紀錄。
- 原因：截至 2026-08-31，registry 沒有高於受影響範圍 `<=4.17.23` 的 lodash release；audit 建議的 `4.17.24` 尚不可安裝。
- 暴露面：目前只由 Nest/Swagger/Vite declaration tooling 間接使用；專案沒有把使用者輸入傳入 `_.template` 的 `imports` key。
- 移除條件：lodash 發布已修補版本，或所有上游移除該相依後，立即刪除 `deps:audit` 的 `--ignore`。
- 下次複查：2026-09-30，或任何 lockfile 更新時（以較早者為準）。


2026-12-01 TP-UI-01-DEP：本分支採用相容的 lodash 4.18.1 override 並對所有副本重新解析；frozen install、graph、root check/test/build 通過，fresh audit 無 lodash 項目。現仍有 3 項其他 high，整體 audit 仍失敗。本紀錄不新增任何例外；SvelteKit 的處置方案仍待使用者確認。證據見 [TP-UI-01-DEP Task](../../project-tasks/TP-UI-01-DEP-audit-remediation.md) 與其 Spec §12。
