# Recall, optional service and privacy

Use the current device launcher via Node.js. Check the command catalog for flags. For example, `node "$DEVICE/engine/einzbern.mjs" emx-telemetry status` reads the persistent choice. Defaults are off. With an explicit request, change the final argument to `on` or `off`. Opting out leaves earlier data on the device. Host-native logs, safety refusals, required governance records and the vector cache have separate purposes.

The rule path works without a resident process. `emx-status` requires the optional resident service. A failed socket check alone does not establish that the engine is broken. The macOS service uses the default device directory, launchd and the verified CPU model bundle installed with the engine. It does not install itself. See the [engine operations guide](https://github.com/tpmoonchefryan/einzbern-experimental/blob/main/docs/resident.md) for dependency setup and verification.

For a supported model deployment verify `ready`, `enabled` and `telemetry` in the service response. Verify a known project reference end to end. For an isolated fallback check, set `EMX_NATIVE_RECALL=1` on one call. Never use production queries, identifiers, caches or event databases in a public issue.

For evidence or writes, follow the installed engine's live configuration and user authorizations. Require actual readback. A model score or a successful injection does not prove user acceptance.

On a registered project, `emx-warm --wait` checks the current source epoch and waits for R, minutes and card indexes. `serviceReady` alone covers process startup. W can defer while indexes build. With `EMX_DIAGNOSTIC=1` a model result has route `model`. Treat `rules-pinned` or `native` as deterministic paths. Keep trace details private.

## Experimental.6

- For R, use `recall --view candidates --query "$QUERY" --at "$UTC"` in the task directory. Search spans the connected library. From an unregistered directory, automatic discovery needs exactly one registered library. Resolve `LIBRARY_NOT_REGISTERED` or `LIBRARY_AMBIGUOUS` before proceeding. Do not guess a project. A project may itself be a result. General knowledge may have no project.
- Check each source and its applicability. A short fact may already fit beside its reference. Read the required records with `recall-read --refs "$REFS" --at "$UTC" --full true`. Verify each result and the library head. Diagnostic slot `reference` with route `resident` identifies a resident read. Governance decisions still need a separate scoped read.
- For W, pass authorized draft text on stdin to `emx-advise minutes` or `emx-advise card`. Review related records across the same library and read them at the same head. For reusable corrections or verified fixes, `emx-advise experience` accepts a JSON object with an `events` array beginning with a topic. Give each event a unique `id`, a `type` and `text`. Use two distinct consecutive corrections or pair an error and a success by `task`. Include the verified `method` on success. Pass prior draft keys in `seen` or `rejected` for this library. Review new draft text against the returned advice. Never write automatically.
- For a follow-up search, send `emx-event recheck` a JSON object with a `session` identifier and an ordered `events` array. Each event needs a type and text. Supply the current topic, then the relevant context and a new result, error or correction. Check `response.action`, `response.reason` and `response.attempted`. Carry the returned `deliveryKey` with the corresponding event on later calls to avoid duplicate suggestions. If a search returned `response.recall`, verify the references exactly as for R. A repeated clue or a bare follow-up can stay silent. This command needs no telemetry. Ordinary `emx-event` remains an opt-in shadow evaluation.

## Draft safety across Experimental versions

W offers suggestions only. Never retry an actual write based on draft retries. A deferred response or a nonzero exit is incomplete. In a controlled evaluation, verify the same library, project binding and authoritative head independently before and after each suggestion. If the head changes, preserve the attempt and repeat only the read-only check against the new head. On earlier Experimental versions use the registered project and the supported commands for that installation.

Check `response.readPolicy` and `response.writePolicies` at startup. The resident defaults to fusion for R and W cards, and lora for W minutes. Explicit lora and assisted R policies are experimental comparisons.

For setup or a handoff, use a relevant title to locate the instructions. Read the authorized references together with `recall-read --refs <refs>`. Verify the library and event head against the candidate response when available. Check each exact reference and its `ok` result. Refresh changed evidence before relying on it. Follow the separate scoped read for governance decisions.

Check the resulting command independently. For an unattended handoff, include the required global options on each command and verify a noninteractive read-only operation within the authorized scope. Report attachment only after confirming the intended session. Keep credentials and private source text out of the handoff. Keep telemetry off unless opted in.
