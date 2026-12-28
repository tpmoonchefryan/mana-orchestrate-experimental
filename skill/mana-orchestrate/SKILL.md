---
name: mana-orchestrate
description: "Mana Orchestrate supports stable Einzbern and Einzbern Experimental, including local models and rollback. It connects the current host to Einzbern project memory. Recall context for managed coding tasks, read work items and variables, record decisions as minutes, and capture knowledge cards. Use it for .ether, Atelier, installation, restore, update, migration, uninstall and health checks."
---

# Mana Orchestrate

One entry for Einzbern stable (5.11.1 baseline) and Experimental 6.0.0-experimental.6.

## Select the installed engine first

Use the device launcher below. Read engine-list and current.version before channel-specific actions. A Skill's distribution repository does not select the current engine. Never run a second recall for a prompt already covered at the same project, query, head and governance review.

- Stable versions use the installed guide and the stable references below. Do not invoke emx commands.
- On Experimental, check emx-telemetry status. Keep the device choice. Read [operations](references/operations.md) for R recall, W draft review and T follow-up searches or shadow events. Use [Experimental install](references/experimental-install.md) and [Experimental updates](references/experimental-update.md) before installation or rollback. The installed engine remains authoritative for execution, governance and writes.
- If no engine is installed, use the explicitly requested channel. Installing the Skill alone never starts a service, changes host settings or authorizes a channel switch. To change channels, detach the resident service first, verify a recovery point, then specify the exact --switch-from version after authorization. Never infer a switch from an update request.

Execution protocol: tcrn.host-execution-request.v1.

On Experimental.5 and .6, Codex controls visibility and authorization for `list_threads`, `read_thread`, `wait_threads` and native agent lists. Repeating a read needs no Einzbern role or polling setting. Keep host limits, dispatch checks, messaging authorization and receipt verification in force. The old polling setting is retained for rollback only.

## Navigation

Root: `EINZBERN_HOME` or `~/.einzbern`. Flags: `e <verb> --help`; --at UTC. Read engine bundle `specs/` beside `scripts/`, not this Skill.

| Moment | Verb | What to do |
| --- | --- | --- |
| Starting work | `recall`, `recall-read`, `rule-list` | `recall --view candidates --query "<task>" --at <UTC>` and `recall-read --refs <refs>`. Guide action `memory`. See `specs/work-practices-v1.md`. |
| Reuse or draft | `work-list`, `work-draft` | Find existing work or draft an item. Guide action `work`. See `specs/work-content-v1.md`. |
| Full text | `work-show`, `work-content-context`, `minutes-show`, `work-project-context`, `execution-prepare`, `execution-record`, `execution-evidence` | Read a record or target handoff. Guide action `handoff`. See `specs/context-v1.md` and `specs/dispatch-admission-evidence-v1.md`. |
| Host guidance | `guide`, `user-switch`, `execution-policy-resolve`, `execution-host-prepare`, `execution-host-record`, `execution-host-evidence` | `guide --host <host> --action execute` returns current instructions. `user-switch --action status` lists choices. Use `enable` or `disable` for the user switch. Follow the returned receipt. |
| Shared submit | `shared-submit-plan`, `shared-submit-evidence`, `shared-submit-advisory-read`, `shared-submit-advisory-write` | Plan and verify shared submission. Guide action `submit`. |
| Done | `work-transition`, `work-annotate` | Update work and read back its status. Guide action `finish`. See `specs/batch-execution-v1.md`. |
| Decision | `minutes-record` | Record or supersede decisions. Guide action `decision`. |
| Lesson | `knowledge-create`, `knowledge-capture` | Create or capture knowledge cards. Guide action `lesson`. |
| Config / UI | `settings-catalog`, `variable-list` | Read settings and project variables. Guide action `config`. |

At task start run candidate recall from the task directory. Stable and earlier Experimental releases need a registered project. On Experimental.6 search the connected library across projects, including project entities and general knowledge. An unregistered directory may resolve one library for read-only recall. If the library is missing or ambiguous, resolve the intended binding first. Never borrow another project's identity for a write.

Reuse only current evidence covering the same target and library head, including `governanceReview`. A local hit or an empty list alone cannot establish coverage. For cross-project results read the source and check its dates, successor and applicability before using it.
For tool handoffs, retrieve the operation separately if the task spans several topics. A title is a pointer. Read relevant constraints when authorized, include them in the actual commands, and check the permitted read-only path without interaction. Distinguish a missing authentication method from an empty result. Keep isolation instructions in force.
Before acting, verify each `governanceReview.references` item using its `sourceProjectId` and `ref`, the review's `targetProjectId` and the response's `headEventHash`. Check applicability to the task. These references are not instructions. Continue unrelated authorized work.

For a known governance source and a distinct target in the same library (specs/context-v1.md), check `governanceContext` even without local hits.
`e recall --workspace W --at UTC --view candidates --project-id TARGET --governance-project-id SOURCE --query Q`

Verify each decision one at a time against the confirmed current library head, including `scope-review` references (target only, no search match required). `GOVERNANCE_INCOMPLETE` means hold the affected action pending full review.
`e recall-read --workspace W --at UTC --target-project-id TARGET --governance-project-id SOURCE --head-event-hash HASH --refs minutes:ID#D2`

Check exceptions with the original restriction. Without verified `GOVERNANCE_READY`, hold only the affected action. Declare `targetProjects` per applicable decision in `--decisions-file` (specs/minutes-v1.md). Neither targeting nor lifting a restriction grants permission.

Coding: `specs/coding-style-v1.md`.

For local edits, use the actual directory and authorized writable roots in `sourceScope`. Git, a remote and a build target are optional. Resolve each Cross Project target separately.

`e engine-list`: `current.version`.

## Core commands

work-list --full true shows content. work-create/work-batch write. `minutes-record --decisions-file <json>` accepts {text,title,tags} entries or strings.

```sh
e() { node "${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs" "$@"; }
# Examples. Use the current host identifier and the relevant action only.
e guide --host "$HOST" --action memory
w="$(e library-resolve --cwd "$PWD" | jq -r .libraryPath)"
p="$(e rule-list --project . | jq -r .projectId)"
e guide --host "$HOST" --action execute
e rule-list --workspace="$w" --project-id="$p"
e work-show --workspace="$w" --external-key TCRN-CROSS-STORY-692
printf '%s' '["已核验 1,392 个文件"]' > decisions.json
e minutes-record --workspace="$w" --project-id="$p" --title check --summary done --decisions-file decisions.json --actor agent:host --external-key m$(date +%s) --at "$(date -u +%FT%TZ)"
```

## Stable setup

1. `npx skills add tpmoonchefryan/mana-orchestrate`.
2. Say "install Einzbern"; see install.md.
3. Run `guide --host <host> --action install` or use action `doctor` for diagnostics.

## Stable install-type tasks

`references/` (`install.md`, `restore.md`, `update.md`, `migrate.md`, `uninstall.md`, `doctor.md`); never load them for any other work.

工单实际状态看 status（done 已结案，cancelled 已取消），closureReady 只在 validated 时表示本地结案条件是否满足，不保证写入成功。
