# Update and rollback

Record the active and previous version with `engine-list`, the registered project and the current backup evidence. Verify the backup before an update. A release install can change the active engine for every connected host. Ask before making changes beyond the request.

If a managed resident service is active, use the matching deployment's rollback procedure first. The installed service script's `rollback` detaches a service attached to an existing engine. The source installer's rollback may also switch the engine. Inspect `engine-list` again before deciding whether to switch. Do not queue multiple rollbacks.

For an engine-only install with a verified previous version, invoke the launcher with `engine-rollback --at <UTC>` and confirm the new current version. If there is no known prior version, use the installed guide. Do not overwrite the live library with an old snapshot to undo software changes.

After an authorized switch run `doctor --project <project>` and a candidate recall in the actual registered directory. Confirm host integration, mandatory references, telemetry choice and the expected version. For restoration or migration, review the corresponding installed guide and the current binding first.

The model cache is independent of the engine version. While the service is detached, use the installed engine's `emx/scripts/models.mjs status` and `verify` via Node. Use `rollback` to select the previous compatible cached model or rules on first installation, and `use 1.0.0` to recheck and select this version. Engine rollback keeps every content-addressed cache. Do not delete indices or open model files from another installation.

## One managed Skill

The current-version pointer selects the channel. Detach before an update. Use the unified installer with --version 5.11.1 for stable (including offline archives). Experimental downloads require the paired version. To authorize a deliberate cross-channel move, include --switch-from OLD_VERSION after checking backups and the active version. Do not overwrite host-managed directories with another distribution.

The .6 installer accepts .5 as the current source version. To reinstall .5 use its own installer and verified package. To return to a verified previous installation, use the engine rollback procedure above. Model pack 1.0.0 stays pinned to its original release and manifest. Preserve the device's telemetry choice.

On an existing managed device after switching engines, run Node on the new installed emx/scripts/skills.mjs with plan, then migrate. This checks registered copies, backs them up and retires only matching 6.0.0-experimental.1 auxiliary copies. Keep the backup path. If undoing the migration, detach the current service and use the same installed script with restore BACKUP before rolling the engine back. Leave user edits intact. Fresh devices use setup. Run doctor and check the selected version and prompt hook again.
