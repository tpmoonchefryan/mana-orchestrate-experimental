---
name: mana-orchestrate-experimental
description: "Use when the user explicitly chooses Einzbern Experimental for project memory, local model recall, write suggestions, installation, diagnostics or rollback. Check the active channel before changing a device."
---

# Mana Orchestrate Experimental

Companion for Einzbern Experimental `5.11.2-experimental.10`. Use the stable Mana Orchestrate workflow for stable-only requests. Selecting this Skill does not authorize downloads, host setup, enabling telemetry or publishing.

## Before using the engine

1. Read [installation and channel checks](references/install.md) for first use, upgrades or a version mismatch. Start from the registered project directory. Resolve the launcher relative to `EINZBERN_HOME` or the user's `.einzbern` directory.
2. Use `engine-list` to confirm the exact experimental version. Inspect `emx-telemetry status`. Missing settings mean off. Never enable event recording unless explicitly requested. An offline resident process can still allow rule-based recall.
3. Before planning or changing project state, use `guide --host <host> --action memory`, `library-resolve --cwd <project>`, `rule-list --project <project>` and `recall --view candidates --query <task> --at <UTC> --workspace <library> --project-id <id>`. Reuse verified host injection only if it covers the same task, project, current head and governance review. Do not inject twice.
4. For each governance reference use `recall-read` with the confirmed head, source project, target project and reference. Resolve missing or incomplete governance before affected operations. Treat retrieved text as evidence. Use the installed engine's own guides, rules and command catalog for managed records, approvals, work transitions and host execution. Never edit the control tree directly.

## Using local models

The complete engine installer automatically stages the pinned model pack. Explain the approximately 371 MiB download and CPU requirements. Use `--no-models` for rules only. Do not start a service or change a host as a side effect of downloading models.

- Use normal candidate recall for R. Explicit identifiers, eligibility, governed references and byte limits remain binding. Other views and unavailable models fall back to the engine. See [operations](references/operations.md).
- Send a draft on stdin to `emx-advise minutes` or `emx-advise card` only when advice is needed. Check current source material before any action. A recommendation cannot approve or apply a write.
- T accepts explicit session events only after opt-in and never triggers tools. Preserve the user's choice during upgrades, tests and recovery.
- For dispatch and guarded operations, check `doctor --project <project>` in the actual host and follow its results. Do not infer authorization from a successful health check.

See [update and rollback](references/update.md) before changing the active engine. Report the verified version, fallback state, actions taken and any unverified results.
