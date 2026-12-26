# Playtesting

> Historical checkpoint. See [current acceptance and release status](completeness.md) before using any pending status or rollback instruction.

See [family controls, display settings and paired rollback](family-controls.md) for the latest Milestone A acceptance record.

Keep the [80-item reference](../reference/data/coverage.csv) unchanged. Record results separately by milestone. Start with [the local family preview checks](milestone-a.md) and [hosted checks](hosted-preview.md).

For each run record the revision, setup, browser or device, viewport, inputs, expected behavior, observed outcome, failures, corrections and rerun. Label physical devices, emulators, synthetic identities and human observations separately. Keep raw captures, accounts, codes and saves private. Use only reviewed and redacted evidence in GitHub.

See the [login checks](login.md) for the controlled switch from the family gate to individual accounts.

See [the illustrated preview and stairs](illustrated-stairs.md) for the local successor, comparison procedure, new input checks and rollback.

## First checks

- Walk around three occupied seats. Dress, decorate, carry the bookcase downstairs, craft a mat and protect the kitchen. Verify the player can still leave.
- Time a normal start and an independent Try Night 3 start. Reload mid-wave and verify timing, damage, inventory, sleep, dawn and exactly one payout. Check early victory and timeout with queued attackers.
- Compare a seeded replay headlessly and in both looks. Swap during the wave, reload and compare canonical hashes. Remove one model and verify picking and collision still work.
- Check keyboard, tablet landscape and phone touch layouts. Record frame rate and time to first outfit, decoration and defense. Distinguish measured times from design targets.

For milestone B use separate signed-in clients and disposable accounts. Retest account controls and check concurrent final-seat joins, owner absence, one contested item, reconnects and durable recovery after restart. See the [full acceptance checks](../reference/handoff.md#acceptance-checks).

The [crafting v2 player guide and acceptance matrix](crafting-v2.md) covers the expansion branch and its release checks.
