# Changelog

## 0.9.3 · 2026-12-20

- Schedule visible Claude Code Agent requests for clear, eligible tasks when delegation is enabled. Keep normal permission checks in place.
- Record a worker’s result before handing control back to Claude Code so a fast reply can release the next group.
- Show worker starts, replies and the last saved run after resuming a conversation. Flag implementation replies without observed work.
- Ask Claude to check outstanding items when a direct edit may cover only part of a mixed request.

## 0.9.2 · 2026-12-20

- Fix two hook calls rejected by Claude Code 2.1.353 during installation. Keep the delegation recovery changes from 0.9.1.
- Update directly from 0.9.0 after a failed 0.9.1 installation. Remove the unchanged 0.9.1 upload only after a successful update.
- Validate the public and packaged plugin and marketplace with the pinned Claude Code CLI on pushes and pull requests.

## 0.9.1 · 2026-12-20

- Fix a delegation stall where AutoEffort rejected a launch, treated the next attempt as a duplicate and blocked dependent work.
- Allow project inspection and direct recovery for unfinished assignments when a local launch fails and no workers are active. Keep permission checks and refusals in force.
- Report background workers separately and update usage when their completion arrives. Retain 0.9.0 settings and statistics on upgrade.

## 0.9.0 · 2026-12-20

- Persist Global, Project and Session counters and recent decisions across restarts. Reconcile concurrent updates and retry failed writes.
- Count observed usage even with missing or numeric effort, unsupported models, Preview and Off. Distinguish unavailable reports from measured zero usage.
- Add keyboard scope switching, saved dashboard options, scoped summaries and storage checks. Show Claude’s own session figures separately when available.
- Add optional aggregate sharing for administrator-enrolled Linux accounts. Keep details private to each account.
- Support direct server upgrades and rollback from 0.8.0. Tracking starts on upgrade because 0.8.0 saved no usage history.

## 0.8.0 · 2026-12-20

First release prepared for a public Claude Code marketplace.

- Install at user scope from GitHub or a local checkout. The optional server build retains the earlier marketplace identity.
- Keep related page and game requirements together across both prose and checklists. Recognize more explicit requests to avoid workers.
- Distinguish game modes and simple color changes from complete builds.
- Preview multiline checklists, inspect pass-through decisions with `/autoeffort doctor` and discard pending plans when submission fails.
- Add an offline interactive demo generated from the shipped router, with sample usage and agent comparisons.
- Include the plugin icon, keyboard guide, repository checks and installer recovery tests.

## 0.7.0

- Introduced optional Auto delegation, explicit review and dependency checks, a five-page usage panel and an offline preview.
- Added worker identity and completion checks, model-aware pricing coverage and interrupted server update recovery.

## 0.6.0 and earlier

- Established local effort routing, model-specific limits, one-turn overrides, the keyboard menu, optional workers and the manual Linux server installer.
