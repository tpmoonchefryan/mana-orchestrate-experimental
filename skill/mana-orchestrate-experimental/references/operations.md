# Recall, optional service and privacy

Use the current device launcher via Node.js. Check the command catalog for flags. For example, `node "$DEVICE/engine/einzbern.mjs" emx-telemetry status` reads the persistent choice. Defaults are off. With an explicit request, change the final argument to `on` or `off`. Opting out leaves earlier data on the device. Host-native logs, safety refusals, required governance records and the vector cache have separate purposes.

The rule path works without a resident process. `emx-status` requires the optional resident service. A failed socket check alone does not establish that the engine is broken. The macOS service uses the default device directory, launchd and the verified CPU model bundle installed with the engine. It does not install itself. See the [engine operations guide](https://github.com/tpmoonchefryan/einzbern-experimental/blob/main/docs/resident.md) for dependency setup and verification.

For a supported model deployment verify `ready`, `enabled` and `telemetry` in the service response. Verify a known project reference end to end. For an isolated fallback check, set `EMX_NATIVE_RECALL=1` on one call. Never use production queries, identifiers, caches or event databases in a public issue.

For evidence or writes, follow the installed engine's live configuration and user authorizations. Require actual readback. A model score or a successful injection does not prove user acceptance.
