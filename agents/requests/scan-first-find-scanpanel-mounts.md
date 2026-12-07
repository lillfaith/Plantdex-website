# Shared Change Request: mount the First Find scan components in ScanPanel.tsx

- From lane: scan (`agent/scan/first-find`)      Needs: `src/components/scan/ScanPanel.tsx` (coordinator exact path)
- Status: NOT applied by the scan lane. Everything it mounts is already merged on the branch, scan-owned and tested.

## Why
The new pieces (`ScanCollectGate`, `ScanReviewActions`, `withReturnTo`) exist and are unit tested but nothing mounts them. Also removes the second allowance sentence ("N identifications left today"), now duplicated by `ScanGoal`'s "Daily limit: N of M scans left".

## Exact diff (6 hunks, additive except one deletion)
1. Imports, after `import { ScanOutcome } from './ScanOutcome';`:
   ```
   import { ScanCollectGate } from './ScanCollectGate';
   import { ScanReviewActions } from './ScanReviewActions';
   import { withReturnTo } from '@/lib/scan-first-find';
   ```
2. Rate-limited sign-up link (~line 757): `href="/account"` -> `href={withReturnTo('/account', '/scan')}`.
3. Directly above `<span aria-hidden="true" className="scan-forest mt-4 block" ...>` (~line 639):
   ```
   <div className="mt-4"><ScanCollectGate signedIn={!!user} /></div>
   ```
   Renders only when signed out: "Sign in to collect" (link `/account?returnTo=%2Fscan`), "Identify only", "Browse cards". Records nothing; replays nothing.
4. Directly above `{confirmBlock && !confirmed && (` (~line 1270):
   ```
   {result && result.candidates.length > 0 && !confirmed && (
     <ScanReviewActions
       onNoneMatch={() => setResult(null)}
       onAnotherAngle={() => { setResult(null); document.querySelector('[data-scan-add-angle], [data-slot-role]')?.scrollIntoView({ block: 'center' }); }}
       onRetry={canIdentify && !busy && !outOfScans ? () => void run(photos) : undefined}
     />
   )}
   ```
   `None match` writes nothing and does not confirm; `Retry` is the existing `run`, so reconcile/single-flight rules stay where they are.
5. Delete the `{typeof result.remaining === 'number' && (...)}` footer block (~1255-1266).
6. (Optional, follow-up) key `confirmingRef` per account+scan+herb with `createSingleFlight()` from `scan-first-find.ts` so a refresh/back/resume cannot replay; `confirmingRef` already blocks re-entrancy within a mount.

## Risk / rollback
No request, receipt, ranking, claim or XP path changes. Revert the hunks.

## Other requests (owner = coordinator)
- `src/lib/return-to.ts` not yet fetched (branch `coord/first-find-wiring` not on origin when this lane ran). `scan-first-find.ts` carries a local `withReturnTo`/`safeReturnPath` stub with the agreed signature; swap for an import.
- `next.config.ts`: optional `NEXT_PUBLIC_IDENTIFICATION_PROVIDER` (plantnet|plantid), set from the same deployment decision as the function's `PLANT_IDENTIFICATION_PROVIDER`, so the consent notice names exactly one provider. Unset keeps the neutral both-providers wording.
- `/account` (AuthForms/account, coordinator) must read `returnTo`/`target` through the validated helper and must not replay any pre-sign-in scan result.
