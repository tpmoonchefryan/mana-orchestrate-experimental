# Install Einzbern Experimental

The Skill contains the installer and its verifier. It does not contain model weights. Run the scripts relative to this Skill's directory. Node.js 24.16.0 is the tested runtime. Use a project-specific test device directory for rehearsal.

1. Find the launcher at `<device>/engine/einzbern.mjs`. The default device is `$HOME/.einzbern`. If the launcher exists, use `engine-list` and read [update guidance](update.md) before changing versions. Never overwrite a running resident deployment. A clone of the engine source is unnecessary.
2. Explain the affected host, device, existing project binding, data backup and rollback target. Get authorization for the requested changes. If an archive has not been published, report that status. Never substitute the stable package or use a branch snapshot as a signed release.
3. With download permission, request only the paired release. From the Skill root the command is `node scripts/install.mjs --version 5.11.2-experimental.10 --home "$DEVICE"`. The installer fetches the engine, checksum and signed proof from [Experimental releases](https://github.com/tpmoonchefryan/einzbern-experimental/releases). On failure stop and keep the current installation intact.
4. For an existing signed download place the matching checksum and signature next to the archive and use `node scripts/install.mjs --archive "$ARCHIVE" --home "$DEVICE"`. An independently built local community archive is only for explicitly authorized development tests in isolation. It requires a separate trusted SHA-256 input. Never rename a failed official download.
5. Confirm `INSTALL_ENGINE_READY`, then use the device launcher to verify `engine-list`, `emx-telemetry status` and `guide --host <host> --action install`. Follow the current guide for a fresh project, restore or repair. Review the plan before applying changes to the host. An engine installation alone leaves project setup and login startup unchanged.

For the optional service, see [operations](operations.md). Use absolute device and project paths resolved at runtime. Keep the registered library in place.
