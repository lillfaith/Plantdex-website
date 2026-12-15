#!/usr/bin/env bash
# Build the RC-TEST iOS package: exactly the production flags and code, pointed at the TEST project, for device verification. Label it RC-TEST; it must never be uploaded.
#   TEST_SUPABASE_URL=https://vgjehmwcpavflbfhbbrp.supabase.co TEST_SUPABASE_ANON_KEY=<publishable key> scripts/release/build-ios-rc-test.sh
# (derived from build-ios-release-1-1.sh: same guards, with the two projects swapped). Original header follows.
# Build the PRODUCTION iOS package (a synced Xcode project) from the current checkout. NOT run by any agent without the owner: it needs the production
# project's URL and PUBLISHABLE (anon) key, which come from the environment and are never written to disk by this script or printed.
#
#   (original, production form) PROD_SUPABASE_URL=https://vygiamigomwlvnwkryyl.supabase.co PROD_SUPABASE_ANON_KEY=<publishable key> scripts/release/build-ios-release-1-1.sh [--skip-verify]
#
# It REFUSES: any URL that is not the production project, the TEST ref anywhere, a key whose role is not anon, a dirty working tree, flags outside
# release/flags.production.env, and (after the build) any bundle that fails scripts/release/check_release_bundle.py. Output: /tmp/PlantDex-ios-release-<sha>.zip
set -euo pipefail
PROD_REF=vgjehmwcpavflbfhbbrp   # the TARGET project of this script (TEST)
TEST_REF=vygiamigomwlvnwkryyl   # the project that must NOT appear (production)
cd "$(dirname "$0")/../.."

fail() { echo "REFUSED: $*" >&2; exit 1; }
[ -n "${TEST_SUPABASE_URL:-}" ] || fail "TEST_SUPABASE_URL is not set"
[ -n "${TEST_SUPABASE_ANON_KEY:-}" ] || fail "TEST_SUPABASE_ANON_KEY is not set"
[ "$TEST_SUPABASE_URL" = "https://${PROD_REF}.supabase.co" ] || fail "the URL is not the TEST project"
case "$TEST_SUPABASE_URL$TEST_SUPABASE_ANON_KEY" in *"$TEST_REF"*) fail "the production project ref is in the build inputs";; esac
python3 - <<'PY' || exit 1
import base64, json, os, sys
key = os.environ["TEST_SUPABASE_ANON_KEY"]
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
[ "$SKIP" = 1 ] || { env -u TEST_SUPABASE_ANON_KEY npm run verify; rm -rf out .next; }
set -a; . release/flags.production.env; set +a
[ "${NEXT_PUBLIC_WHILE_AWAY:-}" = station ] || fail "NEXT_PUBLIC_WHILE_AWAY must be exactly 'station' in a release build ('fixture' and 'station-preview' show made-up data and are TEST only)"
export NEXT_PUBLIC_SUPABASE_URL="$TEST_SUPABASE_URL" NEXT_PUBLIC_SUPABASE_ANON_KEY="$TEST_SUPABASE_ANON_KEY"
unset GITHUB_PAGES SITE_DOMAIN   # a native build has no base path and no custom-domain CNAME

rm -rf out .next
node scripts/expansion/stage-art.mjs >/dev/null 2>&1 || true
npx next build
node scripts/expansion/stage-art.mjs --clean >/dev/null 2>&1 || true
python3 scripts/release/check_release_bundle.py out --prod-ref vgjehmwcpavflbfhbbrp --test-ref vygiamigomwlvnwkryyl
npx cap sync ios
python3 scripts/release/check_release_bundle.py ios/App/App/public --prod-ref vgjehmwcpavflbfhbbrp --test-ref vygiamigomwlvnwkryyl

# Versions: the submitted build is 1.0.0 (1); this one must be higher. Edit RELEASE_VERSION / RELEASE_BUILD in release/version.env, never here.
. release/version.env
sed -i "s/MARKETING_VERSION = [0-9.]*;/MARKETING_VERSION = ${RELEASE_VERSION};/; s/CURRENT_PROJECT_VERSION = [0-9]*;/CURRENT_PROJECT_VERSION = ${RELEASE_BUILD};/" ios/App/App.xcodeproj/project.pbxproj

SHA=$(git rev-parse --short HEAD)
N="PlantDex-ios-RC-TEST-${SHA}"
rm -rf "/tmp/$N" && mkdir "/tmp/$N"
cp capacitor.config.ts package.json "/tmp/$N/" && cp -a ios "/tmp/$N/ios" && mkdir -p "/tmp/$N/node_modules" && cp -a node_modules/@capacitor "/tmp/$N/node_modules/"
rm -rf "/tmp/$N/ios/App/Pods" "/tmp/$N/ios/App/build"
git checkout -- ios/App/App.xcodeproj/project.pbxproj   # leave the checkout as it was
( cd /tmp && rm -f "$N.zip" && zip -qr "$N.zip" "$N" )
echo "built /tmp/$N.zip  (version ${RELEASE_VERSION} build ${RELEASE_BUILD}). Open ios/App/App.xcodeproj in Xcode, Product > Archive. Not tested on a device."
