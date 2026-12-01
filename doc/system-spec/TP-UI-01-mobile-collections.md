# TP-UI-01 R6 shared collection components

Task: ../project-tasks/TP-UI-01-mobile-collections.md. Approved design: Talent Pool R6; source /Users/ericzhan/Documents/SIRAYA-project/talent-pool-worktrees/TP-UI-01-R6-mobile/packages/ui and docs/system-spec/wireframes/preview/mobile-layout-proposal.html. TP Dev first has been satisfied (dec05242/PR63/deployment01f1ea4095471a9cb61bda1d1be7ebcd).

## Seven-part technical design
| Item | Change | Plan |
| --- | --- | --- |
| Backend API | Not involved | No endpoints copied or changed; callbacks belong to consumers. |
| Table/schema | Not involved | Generic row/column props only, no database knowledge or migration. |
| Backend mechanism | Not involved | No business selection/deletion/download services move into UI package. |
| Resources | Unchanged | Existing source package/build/CI only; no new app, job, storage, grants or npm publish. |
| Frontend UX | Promote approved design | Persistent search and right-hand44pxfilter/sort/More in one phone row; spacious mobile cards with identity/status, label/value fields and footer metadata/actions. Desktop semantic table stays unchanged. |
| UI components | Additive | Promote generic NotionTable/column-prefs/display-menu modules from TP to packages/svelte/ui/src/lib/ui, following upstream aliases/exports and catalog. Add optional mobile roles/footer snippet. Modify ONLY necessary DataViewToolbar responsive layout; do not wholesale replace upstream or backport TP-only query/label adaptations. |
| Frontend mechanism | Existing controlled model | Rows/query/column prefs/actions owned by consumer, no storage/cache/permissions logic introduced. Maintain existing upstream operator/query API semantics and toggle/persistent modes. Examples use synthetic generic rows, no TP-specific business fields or APIs. |

## Acceptance
- Generic imports work via @platform/svelte-ui/notion-table; proper public types/README.
- One column definition drives desktop table and mobile cards; optional mobile title/status/footer; selection and row actions are consumer-provided snippets and remain capability-gated by callers.
- Controlled prefs reconcile unknown/new/locked columns; metadata/footer does not bypass hidden columns. No duplicate IDs or unsafe HTML.
- Mobile16pxcard padding/gaps,14pxfield row gap, readable wrapping; toolbar same row at320withfilter/sort/More (all44px targets). Preserve existing toggle mode and desktop contracts.
- TDD for added observable behavior/contract using existing test seams; no speculative framework. Targeted package check/build and relevant existing tests; record actual baseline failures if any. No business APIs copied from TP.
- Update existing doc/system-spec/architecture/ui-module-catalog.md and package usage/provenance. Independent review and PR->dev before downstream import.

## Implementation status (2026-11-27)
Implemented and locally verified on the task branch (uncommitted); see the Task's records. Typography uses only built-in Tailwind sizes, so consumers need no TP theme tokens. Peer is `svelte ^5.20.0`. `searchMode="persistent"` stays visible on phones by design (R6). Phone layout coverage is Chromium Storybook at 320/390px only. Review closure, PR/CI, the dependency-audit decision and the downstream pin are pending.

## R7 status (2026-11-27)
R7 toolbar layout (right-aligned single-row control group, 300px bounded desktop search, 44px phone search; chips on their own row) is implemented from TP `4c49510` (TP Dev `b68e94b`) and verified locally in Chromium Storybook at 1280/1440 and 320/390/430. NotionTable stays at the R6 card layout; calendar and the `leading` snippet are not promoted. Independent review, PR/CI, merge and the downstream pin are pending.

## R7 review fix (2026-11-27)
Supersedes "NotionTable stays at the R6 card layout" above. On phones, exactly one leading utility plus a `mobile: 'title'` column places the utility beside the card title (logical start, 44px target inside the card); otherwise the R6 stacked top row remains. The toolbar's shared layout applies to every search mode (toggle open/close behavior and defaults unchanged). Caller `actions` provide their own 44×44 phone targets; one More trigger on phones is recommended, with batch entry inside More. Root CUA after this fix, independent review, PR/CI, merge and the downstream pin are pending.

## Current dependency qualification (2026-12-01)
Actual: dependency PR27 (Option A) is merged to dev `a090713` (tree-identical to reviewed `5a72000`, CI 46657766317 SUCCESS) and merged conflict-free into this branch (`7653628`). R7 source and stories are byte-preserved from `3d0d110`. On this base: frozen install, deps check/graph, guarded audit (exit 0; default exit 1 on the single known high), package `bun test` 33 / `check` 0-0 / `build`, Storybook 11 files / 87 tests, and root check/build/test (API 30 suites / 60 passed / 1 skipped) all pass. R7 contracts and public API are unchanged. Root CUA at 320/390/430/1280/1440 on the compiled Storybook passes (see below). Remaining: final independent re-review, PR26 CI, merge, exact consumer pin, actual consumer parity and each consumer's Dev deploy/UAT.


### Root CUA requalification (2026-12-01)

Actual compiled Storybook was checked through CUA at320/390/430/1280/1440 against the approved R7 controls/card rules. All widths have no horizontal page overflow; the toolbar controls share a vertical center, phone targets are44px high, PC search is300px and the whole group ends16px from the viewport edge. Phone cards retain16px padding,17px titles and a44×44 selection label before title text without overlap. Click selects and keyboard Space clears without invoking the row action; desktop remains a table. Ten JPEG screenshots, DOM measurements and executable qualification assertions are retained privately at `outputs/TP-UI-01-resume-20261201/r7-upstream/cua/`. Viewport override was reset.

The controlled Storybook demo deliberately exposes selection continuously; **this does not claim consumer More→batch mode, any real-device test or Pipeline Dev UAT**. Those caller-owned behaviors and actual business pages are qualified after exact merged-pin import. Source/story bytes remain unchanged from3d0d110; no new UX/API/resource mechanism was introduced. Independent final source review and required PR26 CI are pending.

## Current status and consumer adoption (2026-12-01)
Supersedes the "pending PR26 CI / merge / exact consumer pin / manual CUA" wording in earlier sections (kept as history). PR26 is merged to dev `b3a8682` (tree identical to reviewed `150c38e`, CI 46661542178 SUCCESS, final independent Opus GO); package subtree `d6cab5a980bf6ac7eb45bdcd1470ca1c1beab199`; root actual compiled-Storybook CUA at the five widths passed. Dependency PR27 is merged (`a090713`); the conditional single Kit GHSA exception (expires Dec 8 Taipei) is unchanged and no main/Production grant exists. The pin stays valid after docs-only metadata merges.

Consumer cs-platform PR524 (App 0.37.0, approved runtime checkpoint `4ae4a957`, approved) vendors the exact b3a8682/d6cab5a src/tests (no fork) and adopts Chat/Customer/Provider collections; domain query, native pin, export, readonly, custom fields, HubSpot and bulk rules stay consumer-owned. Its local verification and independent review passed, and CUA used synthetic read-only fixtures (no real device/business write; not all other callers exhaustively checked). No new cloud resources, Jobs, schema or permissions.

Historical preparation checkpoint (2026-12-01, before any consumer merge or deployment; NOT the authoritative current consumer status): consumer required CI 46680354118 was RUNNING at that time. Current consumer release/UAT status is owned by the consumer canonical Task (https://github.com/SIRAYA-TECHNOLOGIES/cs-platform/blob/dev/docs/project-tasks/TP-UI-01-mobile-collections.md) and the canonical milestone (https://psgs6xwshvmo.sg.larksuite.com/wiki/BHq5wgKj6iTmvMkFVbxlFu98g5d?table=tblpHbh8FbYMkqlB&record=reczz28ea28aEdH3); this upstream spec does not duplicate it and claims no consumer CI result, deployment or UAT. The WorkItem remains ongoing (not complete) until downstream user UAT; Production/main/npm publish/cleanup are not granted.
