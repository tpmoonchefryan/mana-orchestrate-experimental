---
name: mana-orchestrate
description: Query Einzbern and Ether for task context, decisions, rules, settings and work. Use for project actions, follow-ups, corrections and Einzbern maintenance.
---

# Mana Orchestrate

Execution protocol: tcrn.host-execution-request.v1.

Compatible with stable and Experimental 6.0.0-experimental.7. Here `e` means the installed device launcher. Use `e engine-list` → `current.version` for channel selection and `e <verb> --help` for supported flags. Use the task directory.

## Query before the first action that depends on stored context

Include implicit prerequisites of the intended action. Skip retrieval when the user forbids it, no stored context is needed or current verified evidence already covers the question. If retrieval is unavailable, identify the missing evidence and continue independent work.

1. Resolve the current object and requested field from the conversation. Keep confirmed context for continuations, replace corrected targets, drop cancelled ones and reset on topic changes. Clarify conflicting identifiers. Include all requested targets and relevant scope or time in one short query.
2. On Experimental.7, use the specific read below when you know the object and field or its decision reference. Otherwise run `e recall --view candidates --query "$QUERY" --at "$UTC"`. For a known governance source add `--workspace "$LIBRARY" --project-id "$TARGET" --governance-project-id "$SOURCE"`. Experimental can search one connected library from an unregistered directory. Resolve ambiguous bindings via `library-resolve` before relying on results.
3. Use verified applicable facts. A candidate ID alone points to a source. For missing detail use `e recall-read --refs "$REFS" --at "$UTC"`, preserving decision suffixes. Check scope, current validity and head. Leave unsupported fields unknown. Surface unresolved conflicts and exclude withdrawn facts.
4. For each required `governanceReview.references` entry use `e recall-read --target-project-id "$TARGET" --governance-project-id "$SOURCE" --workspace "$LIBRARY" --head-event-hash "$HEAD" --refs "$REF" --at "$UTC"`. Check `GOVERNANCE_READY` and applicability for that action. Refresh stale evidence.

## Specific interfaces

Use the installed launcher for `e`, with the verified library path in `W`. These three Experimental.7 commands are local, read-only and accept an optional `--head-event-hash "$HEAD"` to reject drift. Use `--project-id "$PROJECT"` to scope a request.

- `e current-query --workspace "$W" --object "$OBJECT" --field "$FIELD"` or `--ref "$DECISION"` in place of object and field. Keep the decision suffix. Use `--history true` only for an explicit historical request. For `evidence` with a current source, use the cited sentence for an answer or authorized action only when it states the requested fact unambiguously. Do not infer a missing value. For `not_found` only, try one narrow recall with both names. Verify a unique source via `current-query --ref` at the same `--head-event-hash`. Never override a conflict, withdrawal, missing evidence or budget refusal with a candidate. A record number is never a substitute for the value.
- `e variable-query --workspace "$W" --name "$NAME" --project-id "$PROJECT"` returns the effective custom variable and its source. Omit the project for the library setting.
- `e work-query --workspace "$W" --query "$ID_OR_QUESTION"` reads work relationships and acceptance evidence. Resolve ambiguity before acting. Memory reads need no work item.


- For an applicable rule use `e rule-list --project . --condition "$ID_OR_TITLE"` on Experimental.7. An empty match adds no instructions. Earlier versions use `e rule-list --project .`.
- For configuration use `variable-list` or `settings-catalog`. Check scope, source and version. Use `work-show` and `work-content-context` for live work and inherited criteria.
- Use `e guide --host "$HOST" --action "$ACTION"` for operation details. Check write results by reading back the affected record.
- For Experimental recall diagnostics, drafts, follow-ups and telemetry see [operations](references/operations.md). For installation or updates use [Experimental install](references/experimental-install.md), [Experimental update](references/experimental-update.md), [stable install](references/install.md) or [stable update](references/update.md) for the selected channel. Maintenance guides cover [diagnosis](references/doctor.md), [migration](references/migrate.md), [restore](references/restore.md) and [removal](references/uninstall.md).
