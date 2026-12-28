#!/usr/bin/env bash
# Build the PRODUCTION iOS package (a synced Xcode project) from the current checkout. NOT run by any agent without the owner: it needs the production
# project's URL and PUBLISHABLE (anon) key, which come from the environment and are never written to disk by this script or printed.
#
#   PROD_SUPABASE_URL=https://vygiamigomwlvnwkryyl.supabase.co PROD_SUPABASE_ANON_KEY=<publishable key> scripts/release/build-ios-release-1-1.sh [--skip-verify]
#
# It REFUSES: any URL that is not the production project, the TEST ref anywhere, a key whose role is not anon, a dirty working tree, flags outside
# release/flags.production.env, and (after the build) any bundle that fails scripts/release/check_release_bundle.py. Output: /tmp/PlantDex-ios-release-<sha>.zip
set -euo pipefail
PROD_REF=vygiamigomwlvnwkryyl
TEST_REF=vgjehmwcpavflbfhbbrp
cd "$(dirname "$0")/../.."

fail() { echo "REFUSED: $*" >&2; exit 1; }
[ -n "${PROD_SUPABASE_URL:-}" ] || fail "PROD_SUPABASE_URL is not set"
[ -n "${PROD_SUPABASE_ANON_KEY:-}" ] || fail "PROD_SUPABASE_ANON_KEY is not set"
[ "$PROD_SUPABASE_URL" = "https://${PROD_REF}.supabase.co" ] || fail "the URL is not the production project"
case "$PROD_SUPABASE_URL$PROD_SUPABASE_ANON_KEY" in *"$TEST_REF"*) fail "the TEST project ref is in the build inputs";; esac
python3 - <<'PY' || exit 1
import base64, json, os, sys
key = os.environ["PROD_SUPABASE_ANON_KEY"]
if key.startswith("sb_secret_"):
    sys.exit("REFUSED: that is a secret key, not the publishable key")
if key.count(".") == 2:
    p = key.split(".")[1]; p += "=" * (-len(p) % 4)
    role = json.loads(base64.urlsafe_b64decode(p)).get("role")
    if role != "anon":
        sys.exit(f"REFUSED: the key's role is {role!r}, not 'anon'")
PY
[ -z "$(git status --porcelain)" ] || fail "the working tree is not clean: commit or stash first"
for v in NEXT_PUBLIC_WHILE_AWAY NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW NEXT_PUBLIC_BOSS_FORMS NEXT_PUBLIC_EXPANSION_PILOT NEXT_PUBLIC_ID_LOCATION_HINT; do
  [ -z "${!v:-}" ] || fail "$v is set in the environment; release flags come only from release/flags.production.env"
done

SKIP=0; [ "${1:-}" = "--skip-verify" ] && SKIP=1
# verify runs with a CLEAN environment: the tests pin the default (flags-off) behaviour, so exporting the release flags first fails ~67 of them.
[ "$SKIP" = 1 ] || { env -u PROD_SUPABASE_ANON_KEY npm run verify; rm -rf out .next; }
set -a; . release/flags.production.env; set +a
[ "${NEXT_PUBLIC_WHILE_AWAY:-}" = station ] || fail "NEXT_PUBLIC_WHILE_AWAY must be exactly 'station' in a release build ('fixture' and 'station-preview' show made-up data and are TEST only)"
export NEXT_PUBLIC_SUPABASE_URL="$PROD_SUPABASE_URL" NEXT_PUBLIC_SUPABASE_ANON_KEY="$PROD_SUPABASE_ANON_KEY"
# THE DECK STORE IN THE APP (owner, 2026-12): the "The deck" / shop page shows its Buy button only when the Stripe Payment Link AND the display price are
# supplied. Both are public values (a Payment Link carries no secret) and they are owner inputs, so they come from the environment and are never
# committed: PROD_DECK_PAYMENT_LINK=https://buy.stripe.com/... PROD_DECK_PRICE='$NN.NN'. Unset, the page stays on its honest "not on sale yet" state.
if [ -n "${PROD_DECK_PAYMENT_LINK:-}" ] || [ -n "${PROD_DECK_PRICE:-}" ]; then
  [ -n "${PROD_DECK_PAYMENT_LINK:-}" ] && [ -n "${PROD_DECK_PRICE:-}" ] || fail "supply BOTH PROD_DECK_PAYMENT_LINK and PROD_DECK_PRICE, or neither"
  case "$PROD_DECK_PAYMENT_LINK" in https://buy.stripe.com/*) ;; *) fail "PROD_DECK_PAYMENT_LINK must be a https://buy.stripe.com/ link";; esac
  export NEXT_PUBLIC_STRIPE_PAYMENT_LINK="$PROD_DECK_PAYMENT_LINK" NEXT_PUBLIC_DECK_PRICE="$PROD_DECK_PRICE"
fi
unset GITHUB_PAGES SITE_DOMAIN   # a native build has no base path and no custom-domain CNAME

rm -rf out .next
node scripts/expansion/stage-art.mjs >/dev/null 2>&1 || true
npx next build
node scripts/expansion/stage-art.mjs --clean >/dev/null 2>&1 || true
python3 scripts/release/check_release_bundle.py out
npx cap sync ios
python3 scripts/release/check_release_bundle.py ios/App/App/public

# Versions: the submitted build is 1.0.0 (1); this one must be higher. Edit RELEASE_VERSION / RELEASE_BUILD in release/version.env, never here.
. release/version.env
sed -i "s/MARKETING_VERSION = [0-9.]*;/MARKETING_VERSION = ${RELEASE_VERSION};/; s/CURRENT_PROJECT_VERSION = [0-9]*;/CURRENT_PROJECT_VERSION = ${RELEASE_BUILD};/" ios/App/App.xcodeproj/project.pbxproj

SHA=$(git rev-parse --short HEAD)
N="PlantDex-ios-release-${SHA}"
rm -rf "/tmp/$N" && mkdir "/tmp/$N"
cp capacitor.config.ts package.json "/tmp/$N/" && cp -a ios "/tmp/$N/ios" && mkdir -p "/tmp/$N/node_modules" && cp -a node_modules/@capacitor "/tmp/$N/node_modules/"
rm -rf "/tmp/$N/ios/App/Pods" "/tmp/$N/ios/App/build"
git checkout -- ios/App/App.xcodeproj/project.pbxproj   # leave the checkout as it was
( cd /tmp && rm -f "$N.zip" && zip -qr "$N.zip" "$N" )
echo "built /tmp/$N.zip  (version ${RELEASE_VERSION} build ${RELEASE_BUILD}). Open ios/App/App.xcodeproj in Xcode, Product > Archive. Not tested on a device."
