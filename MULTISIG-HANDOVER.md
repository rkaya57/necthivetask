# Multisig Handover

This project can move the most important live contract ownership away from a single wallet and toward a Terra Classic multisig.

## What Can Be Moved Now

Live contracts that already support owner handover:

- `NECT locker`: `terra1hm5z5p2cks0lv8kt5sampgzzz3l9d4x33pgyxcvdwte6sstcqsnqw29vg7`
- `NECT rewards escrow`: `terra1z350drvtz33k3dcpkgcz2xuerl5p5dy8ud0zjyns796xuq7t9fjs2dx3sk`

Contracts that support owner handover in code but need the live address filled in:

- `NECT vesting`

## What Cannot Be Moved Immediately

The currently deployed treasury controller does not expose owner handover on-chain.

The source code now includes `update_owner` for future deployments:

- [contracts/nect-treasury-controller/src/lib.rs](C:/ustc-hive-task/contracts/nect-treasury-controller/src/lib.rs)

That means:

- you can move `locker` and `rewards escrow` to multisig now
- you should move `vesting` too once the live address is confirmed
- treasury owner migration should happen on the next treasury redeploy

## Generate Ready-To-Use Execute JSON

Run:

```powershell
cd C:\ustc-hive-task\api
npm.cmd run multisig:handover -- terra1REPLACE_WITH_MULTISIG
```

This creates:

- `docs/multisig-handover/locker-update-config.json`
- `docs/multisig-handover/rewards-escrow-update-config.json`
- `docs/multisig-handover/vesting-update-owner.template.json`
- `docs/multisig-handover/treasury-update-owner.future.template.json`

## Recommended Order

1. Create or confirm the Terra Classic multisig address.
2. Execute the locker owner handover.
3. Execute the rewards escrow owner handover.
4. Verify `config {}` on both contracts returns the multisig as owner.
5. Fill in the live vesting address and hand vesting ownership over too.
6. Keep treasury on the current owner until you are ready for the next treasury redeploy.

## Production Notes

- Keep `epoch_submitter` on the backend ops wallet if you still want the worker to submit epochs without multisig signing on every epoch.
- Move only `owner` first; do not change operational submitter roles unless you intentionally want multisig to gate daily ops.
- After handover, any sensitive owner-only changes should be executed from the multisig flow instead of a personal wallet.
