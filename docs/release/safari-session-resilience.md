# Safari reload / backgrounding: capture-session resilience

Status: client mitigation shipped on `agent/scan/session-resilience`; root fix is a SERVER decision for the owner.

## Case table (before -> after this branch)
| Case | Behaviour |
|---|---|
| Full reload | Memory lost, server session stays open up to 10 min (strands 1 of 3). Unchanged: unfixable client-side. Next open asks server; at cap the player sees the cap message. |
| bfcache restore | Module state kept. Before: session reused if `now-opened < 9 min`. Now: `pageshow` persisted re-checks and drops it if not provably fresh. |
| Background 30 s / 5 min | Timers frozen but the check uses the wall clock, so a >9 min gap was already caught at use. Now also re-checked on `visibilitychange` to visible, and a stale failure is cleared. |
| Clock jumps backwards | Before: negative age counted as fresh forever. Now: negative age is never trusted. |
| Tab discard + restore | Same as reload (module state gone). |
| Cap reached (`too_many_open_sessions`) | Message: "You have several unfinished camera sessions. They expire within ten minutes; wait a little and try again..." Lookup (2 photos) stays available. |
| Hung open request | Now times out after 15 s as `network`; the camera never waits forever. |

## Root fix (needs owner decision; no migration added here)
In `open_capture_session`, when the account already has 3 open unused sessions, expire the OLDEST unused one instead of refusing:
```sql
-- inside open_capture_session, replacing the refuse-at-cap branch (names illustrative)
if v_open >= 3 then
  update capture_sessions set expires_at = now()
   where id = (select id from capture_sessions
                where user_id = auth.uid() and used_at is null and expires_at > now()
                order by created_at asc limit 1);
end if;
```
Alternative: `release_my_stale_sessions()` (security definer, `where user_id = auth.uid() and used_at is null`) called before opening.

## Security analysis
Only unused, own, unexpired sessions are ended early, and the freed slot is replaced by a new single-use session, so the concurrent-open bound (3) still holds. Nothing used or receipt-bound is touched, so no replay and no receipt weakening. The daily session limit still counts every open, so evicting cannot be used to farm sessions. An expired session was already unusable. Test: a client cannot end another user's session, nor a used one.

## Alternative: tab-scoped sessionStorage
Would survive reload and bfcache. Risks: the nonce is a bearer secret and would sit in script-readable storage (XSS, extensions, devtools), contradicting the memory-only rule; it survives a reload into a possibly expired or spent session, needing the same validation; behaviour on iOS tab discard is inconsistent. Not recommended.

## Recommendation
Server-side oldest-unused eviction at the cap. It fixes reload, discard and crash uniformly with no secret in storage.
