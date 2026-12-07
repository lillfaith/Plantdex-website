# First Find demo species (scan lane + ui lane)

Decision: ONE species end to end, **Dandelion (`taraxacum-officinale`, Common)**.
- Card art 800/400/112, sprites sprout/growing/flowering and still exist; `audit_sprites.py taraxacum-officinale` passes (see audit.md section C).
- Scan lane: `CollectFlow` (Find, Scan, Unlock, Collect) now uses Dandelion for the sprite AND the card. It was red clover for Find/Scan and dandelion for the card. It sits in an expandable section below the camera.
- `ScanScout` (`public/scan/scout.png`, human-owned, `build_scan_scout.py`) stays a species-less archetype: no change.
- ui lane: `WelcomeScenes` Discover/Collect already use Dandelion (`GREETER`); please keep it. Remaining clover use (`WelcomeScenes` Garden "Learned", `AppWalkthrough`) is a Garden sample, a different scene, not a scan demo.
- Final static pose is frame 0 of the dandelion sprite at the flowering stage (legible resting pose; reduced motion shows it).
- White clover has no card or sprite: never use it. Red clover is the fallback only if the owner wants a clover.
