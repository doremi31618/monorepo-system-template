# TP-UI-01 R6/R7 generic mobile collections promotion

Work Item ID: TP-UI-01
Status (2026-12-01): InProgress — upstream R7 is qualified and merged (PR26 dev `b3a8682`, tree identical to reviewed `150c38e`, CI 46661542178 SUCCESS, final independent Opus GO; package subtree `d6cab5a980bf6ac7eb45bdcd1470ca1c1beab199`), and the source pin b3a8682/d6cab5a is immutable. Consumer cs-platform PR524 (App 0.37.0, approved runtime checkpoint `4ae4a957436ac80a8eb47f87295b3af6ecf8b1dc`) has adopted and been approved against that pin. Current consumer release/UAT status is tracked in the consumer canonical Task (https://github.com/SIRAYA-TECHNOLOGIES/cs-platform/blob/dev/docs/project-tasks/TP-UI-01-mobile-collections.md) and the canonical milestone (https://psgs6xwshvmo.sg.larksuite.com/wiki/BHq5wgKj6iTmvMkFVbxlFu98g5d?table=tblpHbh8FbYMkqlB&record=reczz28ea28aEdH3), not duplicated here. The WorkItem stays ongoing (not complete) until downstream user UAT. Production/main/npm publish are not granted. Earlier status text below is historical.
Branch: codex/TP-UI-01-mobile-collections
Base: origin/dev c7783e0c3ee2912eab61acea76dc7bca3811a26a
Spec: ../system-spec/TP-UI-01-mobile-collections.md

User approved R6, explicitly requested monorepo promotion then Databricks Pipeline transplant, and reordered delivery to Talent Pool Dev first. This prerequisite is satisfied: TP dev dec05242fe2b8e079535f438b7f90d24642a1cc0, PR https://github.com/SIRAYA-TECHNOLOGIES/talent-pool/pull/63, App deployment01f1ea4095471a9cb61bda1d1be7ebcd SUCCEEDED, exact8routes/2assets, REST/MCP19permissions, resource/Job settings unchanged. Source implementation64f5a17 (docs headb7af0ac; identical whole Git tree to merged Dev).

This continues the approved TP-UI-01 scope/early implementation; no new requirement interview needed. Preserve user's uncommitted main checkout and all other worktrees. Existing backend/API/schema/resources/permissions/query semantics are outside scope. No npm publish/main/Production or worktree cleanup before user Dev validation.

Implementation CLI: Sonnet; debugging and independent review: Opus, per user preference. Root handles commits/PR/merges. This library has no new standalone Dev resource; consumer acceptance uses TP Dev and subsequent Databricks Pipeline import.

Tasks: generic components/contract tests; UI catalog + usage + provenance; independent review; PR to dev and CI; downstream pinned import.

## Implementation record (2026-11-27, Sonnet; uncommitted for root review)

Changed: `packages/svelte/ui/src/lib/ui/notion-table/*` (NotionTable, NotionMoreMenu, ColumnDisplay, column-pref helpers, labels, `NotionCommand`), `ui/checkbox/*` (upstream had no Checkbox; ported the generic bits-ui primitive), `DataViewToolbar` responsive layout only, README, `architecture/ui-module-catalog.md` (NOTION-TABLE-001 + usage/provenance), `architecture/data-view-toolbar.md`, Storybook `NotionTable.stories.svelte` (synthetic rows) and the updated persistent-search story. No `package.json`/`bun.lock` change; `bun install --frozen-lockfile` used.

TDD: RED first — `tests/notion-table-columns.test.ts` and `tests/notion-table-public-contract.test.ts` failed with "Cannot find module" before the modules existed (23 -> 33 package tests after GREEN). Limits: the Svelte components themselves were imported from the proven TP source (not re-derived test-first); their rendering is covered by the Storybook story and TP's 512 Playwright / 34 Bun evidence, not by new bun DOM tests. Toolbar CSS has no RED test (no CSS seam); a Storybook assertion (persistent search visible on a 320px phone, filter trigger >=44px and on the search row) was added instead and was not observed RED against the old code.

Results: package `bun test` 33 pass; `svelte-check` 0 errors/0 warnings; `svelte-package` build OK; `deps:check` and `deps:graph:check` pass; `build:packages` OK; Storybook Chromium run 11 files / 82 tests pass.

Debugging note: the first toolbar attempt used `max-md:size-11`, which clipped visible labels at 640-767px and failed 10 DataViewToolbarCapacity stories (15/15 on the original toolbar, verified by swapping in HEAD's file); fixed with `min-h-11 min-w-11`, Capacity back to 15/15.

Behavior change to flag: `searchMode="persistent"` now stays visible on phones (R6). Previously it rendered as a toggle there; the old story/doc statements were replaced. `toggle` and desktop are unchanged.

Not done / not claimed: no browser/CUA manual check, no real-device keyboard check, no commit/push/PR. Root-level `bun run test` (API/Web suites) and the dependency audit were not run here.

## Review corrections (2026-11-27, Opus; independent review REQUEST CHANGES)

1. Typography (required): `notion-table.svelte` and `column-display.svelte` used TP-only theme tokens `text-body`/`text-caption`, which this monorepo does not define (Tailwind dropped them silently). Replaced with built-in `text-sm`/`text-xs`, including the `max-md:before:` card captions. RED first: the new Storybook assertions failed with desktop cell `16px` (expected 14px) and phone `td::before` caption `14px` (expected 12px); GREEN after the class change.
2. Phone coverage: `NotionTable.stories.svelte` now has phone stories at 320×568 and 390×844 using the public imports. They check the card's visible order (selection, title, status, label/value fields, footer metadata, footer snippet, row actions), 16px card padding and 14px field gap, 12px captions against 14px values and the 17px title, no page horizontal overflow, and a 44×44 caller-owned selection label that toggles the row when clicked away from the box. A separate story checks that a hidden `footer` column is absent while the footer snippet keeps its divider. Order/spacing and the hidden-footer story passed on first run, so they are characterization coverage, not RED-first.
3. The story and README selection now use a 44×44 `<label>` wrapper; selection state stays with the caller.
4. Docs: README provenance now says the English defaults were kept from TP (`labels.ts` unchanged), not translated. The catalog note about the persistent-search change moved to the `DataViewToolbarOperators.stories.svelte` row.
5. Peer: `@platform/svelte-ui` `peerDependencies.svelte` `^5.0.0` -> `^5.20.0` (`$props.id()`). `bun install --lockfile-only` changed exactly one `bun.lock` line (that workspace's peer entry). `bun install --frozen-lockfile` then reported "no changes"; no resolved package version changed. `bun.lock` sha256 before `1e7941af…`, after `a7040d72…`.

Re-run after corrections: package `bun test` 33/33; `svelte-check` 0/0; `svelte-package` OK; full Storybook 11 files / 84 tests (82 + 2 new phone stories). Root `bun run check` and `bun run build` exit 0. Root `bun run test` exit 0 with `DATABASE_URL`/`TEST_DATABASE_URL=postgres://test:test@127.0.0.1:55459/test` (owned PG16, already migrated by root; no schema change here): API 29 suites / 56 tests passed (1 skipped), Web regression passed, Storybook 84/84. Logs: `/tmp/r6-monorepo-opus-fix/{check,build,test}.log`. An earlier root run without the DB env failed on isolated-DB connections; that was environmental and the corrected run is the one reported. The root `test` script does not run `packages/svelte/ui` bun tests; those were run separately above.

Still open / not claimed: dependency audit (35 vulns: 5 critical, 30 high) is in unchanged resolved deps and stays with root/PR CI and the user's exception decision; no audit, workflow or security-dependency change was made. No real-device/iOS keyboard check, no CUA/manual UI, no deployment, UAT or downstream pin.

## Current hold — R7 user UAT corrections (2026-11-27)

Independent Opus closure: GO for the saved generic code after typography/phone-story/selection-target/docs/peer-range corrections. Package33pass, Storybook84pass, root check/test/buildpass; Web0errors15baselinewarnings. The required typography assertions were observed RED at16px desktop/14px phonecaption then GREEN at14px/12px; remaining layout checks characterize existing behavior. Svelte peer minimum^5.20 is mirrored in one workspace lockfile metadata line; resolved package records identical to c7783e0. Audit35(5critical/30high) matches current baseline; prior PR25 exception does not extend here. No audit bypass or dependencies upgrade.

Before integration, the user now requires three visual corrections: phone calendar to the approved design, PC search/filter/sort/More in a single right-aligned group, phone batch-selection entry inside More. Talent Pool R7 wireframe is being prepared for explicit user review. This saved source is not R7 approval or delivery. Keep all uncommitted work; no PR/merge/downstream pin/deploy/npm publication or branch/worktree cleanup. Next: obtain R7 wireframe approval, implement source corrections, re-review/retest changed scope, then resolve concrete PR audit decision and authoritative import.

2026-11-27 R7 wireframe explicit approval received:「R7 通過，開始實作」. The exact approvedHTML is TP sourceSHA256ecc4729d5d994301f65c6e215ba3446d884f326c6ce8c87b09444e49415309cb. Root is implementing corrected TalentPool App now; mandatory actual-compiled phone/PC parity BEFORE deployment +realDev recheck. Resume generic promotion/adoption AFTER corrected TalentPoolDev is deployed, preserving user Dev-first ordering. This approval does not extend the old PR25-only audit exception and is not consumerDev UAT.

## R7 generic promotion (2026-11-27, Sonnet; review pending, uncommitted)

Prerequisite met: TP Dev PR64 merged `b68e94b` (source `4c49510`, docs `8daed68`), deployment `01f1ea4faa091af4be8f4c7638bf6ed9` SUCCEEDED. Approved wireframe `layout-r7-review.html` (sha256 `ecc4729d…9cb`). R6 history above is preserved, including the R6 typography/selection/peer fixes.

Generic delta from TP (`git diff 64f5a17 4c49510 -- packages/ui`): only `data-view-toolbar.svelte` and `notion-table.svelte` changed. Ported (layout classes only): non-wrapping, right-aligned control row (removed `sm:flex-wrap`); search wrapper `data-slot="data-view-toolbar-search"` bounded to 300px (min 144px) on `md`+ and `flex-1 basis-0` on phones; search `Input` `max-md:h-11`; `actions` wrapper does not wrap; applied chips right-aligned on `md`+. Evaluated, NOT promoted: the TP-only `leading` snippet (not requested; additive API can wait for a consumer), NotionTable selection-beside-title (spec keeps the R6 card layout; phone batch entry stays a caller-owned More command), calendar and TP theme CSS. Query/operator code, labels, `toggle` defaults and public props are untouched.

TDD: new story `Persistent controls right-align as one group on PC and keep one 44px row on phones` (DataViewToolbar.stories.svelte). RED first, log `/tmp/r7-monorepo-implementation/red.log`: `search bounded at 1280: expected 1015.7 to be <= 300.5` (search stretched). GREEN after the toolbar change. Limits: the phone 320/390/430 assertions (one row, 44px search/Filter/Sort, no page overflow) were not isolated as RED — the run stopped at the first failing PC assertion, so they are unproven-RED/characterization. The existing `Persistent localized search` story asserted the superseded ">50% of toolbar" width; it was changed to the bounded R7 assertion. Toggle/capacity/operator stories were not edited and still pass.

Results (logs in `/tmp/r7-monorepo-implementation/`): package `bun test` 33/33; `svelte-check` 0/0; `svelte-package` OK; full Storybook 11 files / 85 tests; root `bun run check` and `bun run build` exit 0; root `bun run test` exit 0 with `DATABASE_URL`/`TEST_DATABASE_URL=postgres://test:test@127.0.0.1:55459/test` (existing owned container `tp-ui-r6-monorepo-pg`, no schema change; API 29 suites / 56 tests, 1 skipped). `bun install --frozen-lockfile`: no changes; `bun.lock`/`package.json` diff is still only the R6 peer line. No audit/workflow change; the audit (35: 5 critical, 30 high) is unchanged baseline and the PR25 waiver does not apply here.

Not done / not claimed: no manual or CUA inspection, no real-device check, no PR/CI, no user UAT, upstream not merged, no Databricks pin.

## R7 review fixes (2026-11-27, Opus; independent review REQUEST CHANGES)

This supersedes the R7 section's "NotionTable selection-beside-title evaluated, NOT promoted" and its "toggle unchanged" wording. The earlier text above is kept as history.

- R1, caller action size: root's first CUA evidence (`TP/TP-UI-01-R7-review/monorepo/toolbar-320.png`) and the review found the story's caller "View mode" button at 84×24 on a 320px phone. The R7 story's 44px loop skipped it (`controls.slice(1, 3)`). RED: extending the loop to `controls.slice(1)` failed with `expected 24 to be >= 44` (`/tmp/r7-monorepo-fix/r1-red.log`). GREEN: only the story's caller button got `min-h-11 min-w-11` (`md:min-h-8`). The library still only wraps `actions`. The README now says the caller owns the 44×44 target and recommends one More trigger on phones. The phone control gap is now 8px (`max-md:gap-2`, matching TP), with desktop unchanged; Capacity and Operators stories still pass.
- R2, NotionTable selection beside the title (ported from TP `4c49510`, narrowed): `selectBesideTitle = leading.length === 1 && view.some(c => c.mobile === 'title')`. When true, the leading utility uses `max-md:absolute max-md:start-2.5 max-md:top-3 max-md:before:hidden`. The `before:hidden` is needed because the empty caption pseudo plus the 12px gap pushed the 44px label past the title text. The title gets `max-md:min-h-11 max-md:ps-10 max-md:pt-2.5`, the status `max-md:ps-10`, and the `tr` `max-md:relative`. Otherwise the R6 `max-md:order-1` stacked row stays. Desktop, the select-all header row, footer, prefs, typography and public props are unchanged.
  - RED: the updated phone story failed with `selection beside title at 320px: expected false to be true` (`r2-red.log`). The first GREEN attempt failed `expected 83 <= 73.5` until `before:hidden` was added.
  - GREEN at 320/390/430: the target overlaps the title row, ends before the title text, stays inside the card border, is 44×44, and toggles when clicked in the label padding.
  - The story and README labels dropped the phone `-ms-3.5`.
  - Fallback stories (two leading utilities; no title column) passed before the change, so they are characterization. A mutation to the ungated TP form (`leading.length > 0`) failed both (`r2-mutation.log`), so they do catch the naive port. The source was restored and rebuilt.

Results (`/tmp/r7-monorepo-fix/`, exit codes captured separately): `bun install --frozen-lockfile` 0 (no changes); package `bun test` 0 (33/33), `check` 0 (0/0), `build` 0; full Storybook 0 (11 files / 87 tests = 85 + 2 fallback stories); root `check` 0, `build` 0; root `test` 0 with the owned PG16 `tp-ui-r6-monorepo-pg` at 127.0.0.1:55459 (`DATABASE_URL`/`TEST_DATABASE_URL`; no migration; API 29 suites / 56 tests, 1 skipped; Storybook 87/87). The `bun.lock`/`package.json` diff is still only the R6 peer line. The audit (35: 5 critical, 30 high) is the unchanged baseline; nothing was bypassed and no workflow changed.

Pending / not claimed: root CUA after this fix, independent review closure, PR/CI, upstream merge, Databricks pin, user Dev UAT; no real-device check.

## Root CUA after review fixes (2026-11-27)

Actual Storybook built from the fixed library was checked at320/390/430/1280/1440. Toolbar: all4 phone controls44px high, filter/sort44wide, same row and no page overflow; PCsearch300px and complete group flushright. Table: 44×44 selectionlabel insidecardbesidetitle/status, longtitlewrap, keyboardSpace selected1, desktop remains table, no page overflow across5sizes. Multiutility/no-title fallback cases are covered by the existing Storybook tests and mutationcheck, not claimed manually tested. Evidence outsideGit: TalentPool root outputs/TP-UI-01-R7-review/monorepo/{manual-parity.md,final-toolbar-*.png,final-card-*.png,*-measurements.json}. Viewport reset.

The demo supplies selection all the time; real consumers control More→batch mode and capabilities. Story root16px plus module tbody16px gives cardx32 here; the consuming App must avoid nested cards/extra padding and qualify its own page against R7 before deployment. No consumer-App/physical-device/DevUAT/audit waiver claim. Production and cleanup remain gated. Independent closure and concrete upstreamPR/CI are next; audit35(5critical/30high) remains visible.

2026-11-27 independent Opus closure (session73d7df35) GO for full source/storyscope after R1/R2 fixes; all runtime/story hashes match frozen fix (only root CUA task note added). Package33, fullStorybook87, rootcheck/build/test passed; source and contract tests frozen. Audit35(5critical30high), same33advisoryIDs and unchanged resolved graph; Svelte peer metadata^5.20 only. Opening concrete upstreamPR/CI next, no priorPR25 exception reuse. Latest user asked to continue next TalentPool milestone (Headcount); this is authorization to progress that work, not an audit exception or explicit newDevUAT confirmation. Preserve allbranches/worktrees and no main/Production.

## PR26 CI checkpoint — pending decision (2026-11-27)

PR https://github.com/doremi31618/monorepo-system-template/pull/26 head3d0d110eac235f8f4993b41bcb39aa1b0fd5ebb6. CI45987695821 failed only High/critical vulnerability audit (35 package-level findings:5critical30high); install/migration/deps/graph passed and later check/test/build skipped. Non-audit commands independently passed locally as above. New audit exception question is pending; no merge/pin/import. User asked to continue Headcount next, so its design/wireframe preparation proceeds separately; this is not an exception approval.

Count clarification: earlier33 GHSA identifiers included the CLI --ignore GHSA-r5fr-rjxr-66jc argument. Parsing actual advisory URLs gives32 distinct advisories /35 package-level findings, identical in baseline, candidate and CI. No new finding or dependency version was introduced. Updated comparison evidence in root TalentPool outputs/TP-UI-01-R7-review/monorepo/audit-comparison.json; PR body corrected. The35 severity totals and pending decision are unchanged. Root-owned Storybook server and PG16 stopped after verification, container retained restartable; no other service touched.


## Current resumption and dependency gate (2026-12-01)

User has explicitly accepted Talent Pool Dev (latest accepted runtime c7d954a;「Dev 驗收通過」). This does not accept the Pipeline consumer. Existing R7 source/story scope and previously captured five-width CUA evidence are preserved. The pre-existing six-line PR26 checkpoint note above was saved before this continuation and is retained verbatim.

Fresh audit on unchanged baseline found36 active blocking package/advisory entries (6critical30high), plus the separately ignored lodash finding. Compatible checkpoint a8ad9da fixed33 active findings and lodash, leaving3high. The user then explicitly selected **Option A** (「好，a」) on2026-12-01: Nodemailer ^10.1.4 and one conditional GHSA-3r8g-jcqq-3p5j exception to2026-12-08 Taipei00:00, restricted to the exact approved dev task PR contexts / explicit local work item, known Kit versions and workspaces, and verified remote-functions absence. No previous PR25 exception is reused or generalized.

Separate dependency repair [PR27](https://github.com/doremi31618/monorepo-system-template/pull/27), candidate6488cf7, passed local full regression and independent review. Raw audit has1high0critical; real allowed/denied contexts behaved as specified. Real CI46656185217 passed audit/Check but failed Playwright1.57 installation on Ubuntu26.04 before Test/Build. A bounded compatible Playwright/core1.61.1 lock repair is under verification, with no workflow change. **PR27 is not merged and CI is not green yet.**

After PR27 review/CI/dev integration, merge that authoritative dev into this preserved branch (never unrelated local main), rerun package/Storybook/root qualification plus actual R7 parity, then require independent review and PR26 CI before dev merge. Only its exact merged src/tests/dist package may be imported into the Databricks consumer; no new pin or deploy is claimed. User's all-features-before-Talent-Pool-Production condition and each consumer's separate Dev UAT remain intact.


## R7 upstream requalification on the dev-integrated base (2026-12-01, Sonnet verification; docs only)

Runtime/source base: `7653628fb83d2188d20f2ed86d6edd5fff0220b9` = preserved R7 branch + root metadata `eeb9ae0` + conflict-free merge of reviewed dependency dev `a090713a147ebd6557635c1baeb4e957af52082b`. No unrelated local main imported.

Dependency PR27 (TP-UI-01-DEP, Option A, user 「好，a」): source `5a72000` (GO review of `6488cf7` + runner repair), merged to dev as `a090713` (2026-12-01T13:40Z), real CI 46657766317 SUCCESS on source `5a72000` (complete browser install, Test, Build). `git rev-parse 5a72000^{tree}` equals `a090713^{tree}` (`eef115a1…`), so dev is tree-identical to the reviewed source. Nodemailer 10.6.2, Playwright/core 1.61.1 (bounded lock refresh); raw audit 1 high / 0 critical (`GHSA-3r8g-jcqq-3p5j` only), conditional exception expires 2026-12-08T00:00 Taipei; no new waiver, no main/Production grant.

Preserved R7 source proof: `git diff 3d0d110 HEAD` touches no file under `packages/svelte/ui` and no story; the only app-level change is `apps/storybook/package.json` (dependency versions from PR27). Original reviewed R7 source `3d0d110` is byte-preserved.

Actual results (private logs with commands and exit codes in `talent-pool/outputs/TP-UI-01-resume-20261201/r7-upstream/`, outside Git; DB was the existing owned local PG16, synthetic `test` credentials, 18 migrations already applied, no migration run, no Docker):

| Check | Result |
| --- | --- |
| `bun install --frozen-lockfile` | exit 0, no lock drift |
| `deps:check` / `deps:graph:check` | exit 0 / exit 0 |
| `deps:audit:test` | 13 pass |
| `TP_WORK_ITEM=TP-UI-01 bun run deps:audit` | exit 0 (exception applied: Kit 2.70.x in apps/storybook and apps/web, no remote functions) |
| default `bun run deps:audit` | exit 1 (the known single high; fails closed outside the approved context) |
| `@platform/svelte-ui` `bun test` / `check` / `build` | 33 pass / 0 errors 0 warnings / OK |
| Storybook browser suite | 11 files / 87 pass |
| Root `check` / `build` | exit 0 / exit 0 (web 0 errors, 15 existing warnings) |
| Root `test` | exit 0: gate 13, runtime-task 4, service-ui 2, API 30 suites / 60 pass / 1 skipped, browser-sdk 1, Web regression passed, Storybook 87 |

Counts vs history: package 33 and Storybook 87 equal the reviewed R7; root Storybook went 81 (DEP base) → 87 with R7 stories. No tests were added, skipped or weakened.

Storybook for root's manual CUA at 320/390/430/1280/1440: http://localhost:6006/ (strict port, PID in `r7-upstream/storybook.pid`, log `r7-upstream/storybook-server.log`), started from the compiled R7 library. Not claimed in this verification: any manual/CUA pass (root owns it; see the root CUA requalification below), independent review, PR26 CI, merge, exact pin, consumer Dev UAT, real-device check. Production and cleanup remain gated.


### Root CUA requalification (2026-12-01)

Actual compiled Storybook was checked through CUA at320/390/430/1280/1440 against the approved R7 controls/card rules. All widths have no horizontal page overflow; the toolbar controls share a vertical center, phone targets are44px high, PC search is300px and the whole group ends16px from the viewport edge. Phone cards retain16px padding,17px titles and a44×44 selection label before title text without overlap. Click selects and keyboard Space clears without invoking the row action; desktop remains a table. Ten JPEG screenshots, DOM measurements and executable qualification assertions are retained privately at `outputs/TP-UI-01-resume-20261201/r7-upstream/cua/`. Viewport override was reset.

The controlled Storybook demo deliberately exposes selection continuously; **this does not claim consumer More→batch mode, any real-device test or Pipeline Dev UAT**. Those caller-owned behaviors and actual business pages are qualified after exact merged-pin import. Source/story bytes remain unchanged from3d0d110; no new UX/API/resource mechanism was introduced. Independent final source review and required PR26 CI are pending.

## Current upstream closeout and consumer adoption handoff (2026-12-01; docs only)

Supersedes every "pending PR26 CI / merge / exact pin / manual CUA" statement above, which is preserved as historical.

Upstream actual:

- Dependency Option A PR27 merged dev `a090713a147ebd6557635c1baeb4e957af52082b` (tree equals reviewed `5a72000`; CI 46657766317 SUCCESS). The existing conditional single Kit GHSA exception (expires Dec 8 Taipei) is unchanged; no main/Production grant.
- R7 PR26 (https://github.com/doremi31618/monorepo-system-template/pull/26) merged dev `b3a8682d238d54fdfa43b1dc8d2474ba22dc02fa` (tree identical to reviewed `150c38e`; CI 46661542178 SUCCESS; final independent Opus GO). Package subtree `d6cab5a980bf6ac7eb45bdcd1470ca1c1beab199`; source/story bytes retained from `3d0d110`. Package 33, Storybook 87, API 60 + 1 skipped and root check/build/test passed as recorded above. Root actual compiled-Storybook CUA at 320/390/430/1280/1440 PASS, 10 JPEG retained privately at `talent-pool/outputs/TP-UI-01-resume-20261201/r7-upstream/cua`. Owned Storybook/PG stopped.
- The source pin b3a8682/d6cab5a stays valid after this docs-only metadata merge; no repin is needed for docs.

Consumer (SIRAYA-TECHNOLOGIES/cs-platform) PR524 https://github.com/SIRAYA-TECHNOLOGIES/cs-platform/pull/524, App 0.37.0, head `4ae4a957436ac80a8eb47f87295b3af6ecf8b1dc`:

- Vendor src/tests are exact from b3a8682/d6cab5a; raw 382 dist sha `9f65f711fd62cda76e3f15d04269b0ce88d2a3e1e42eda8dacccb6e3f03f04f9`; existing trailing-whitespace normalization of 21 files sha `4ee819865084a67347184b54ac4209a81d164d58fd459c4afb42315768cd8384`. No vendor fork.
- Chat/Customer/Provider collections adopted. Domain query, native pin, export, readonly, custom fields, HubSpot and bulk rules remain consumer-owned. Mobile More holds batch entry; phone targets 44px; resize preserves visible IDs; capability loss clears selection; AsyncSelect session guards.
- Verification: Node 22.23.5 frontend 3265 / typecheck 0 / build / repro / root 61 + delivery 5 PASS. Final independent Opus APPROVE `4ae4` with no remaining P1/P2. Actual CUA of 3 collections x 5 widths stable on `94fea`, plus current `4ae4` 390/1440 smoke for all 3 PASS, CSS/layout unchanged. Private evidence under consumer `cua`.
- Limits: synthetic read-only fixtures; no real devices and no business writes; not every other caller was exhaustively manually checked.
- No new cloud resources, Jobs, schema or permissions.

Historical preparation checkpoint (2026-12-01, before any consumer merge or deployment; NOT the authoritative current consumer status): consumer required CI 46680354118 was RUNNING at that time. Current consumer CI, dev merge, deployment and user Dev UAT are tracked in the consumer canonical Task (https://github.com/SIRAYA-TECHNOLOGIES/cs-platform/blob/dev/docs/project-tasks/TP-UI-01-mobile-collections.md) and the canonical milestone (https://psgs6xwshvmo.sg.larksuite.com/wiki/BHq5wgKj6iTmvMkFVbxlFu98g5d?table=tblpHbh8FbYMkqlB&record=reczz28ea28aEdH3); the consumer Task and Lark record are updated after the actual Dev deployment. This upstream metadata PR stands independently of that status and claims no consumer CI result, deployment or UAT. The all-features-before-Talent-Pool-Production condition and each consumer's separate UAT remain. No feature branch/worktree cleanup, main/Production or npm publish. WorkItem stays InProgress (not complete).

Consumer source synchronization checkpoint (2026-12-01): strict dev branch protection required including existing closeout docs from `c4ad40a`. The consumer merged those four docs as `ef6cbed53b60e7847dc2a203b2bf2ac224b22c0a`; App, core, packaging script, workflow and static bytes are identical to the reviewed runtime checkpoint `4ae4a957`. CI 46678365064 and 46680354118 were superseded/cancelled; the current candidate uses CI 46682449176. This records the synchronization, not a CI success or deployment. Current release evidence remains in the canonical consumer Task.
