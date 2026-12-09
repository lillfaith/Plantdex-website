#!/usr/bin/env bash
# Plantdex iOS release build: static export + `cap sync ios`, with the release flags, a version bump and hard guards.
#
# NOTHING HERE IS A CREDENTIAL. The Supabase URL and the ANON key (public by design, but kept out of git) are read from
# the environment. The script refuses a service-role key, refuses a URL that is not the target project, and fails if the
# export contains a reference to the OTHER project or to any test/QA surface. It never touches Supabase, GitHub or Apple.
#
# TARGETS
#   RELEASE_TARGET=prod     (default) the App Store binary. Run ONLY after docs/release/v1-rc/PRODUCTION-DEPLOYMENT-PLAN.md has been
#                           executed: production lacks the migrations this build needs until then.
#                           Needs PROD_SUPABASE_URL=https://vygiamigomwlvnwkryyl.supabase.co and PROD_SUPABASE_ANON_KEY (publishable key).
#   RELEASE_TARGET=rc-test  the same Release configuration pointed at TEST, for final device verification. Label it RC-TEST.
#                           Needs TEST_SUPABASE_URL=https://vgjehmwcpavflbfhbbrp.supabase.co and TEST_SUPABASE_ANON_KEY.
#
# REQUIRED ENV  APP_VERSION (e.g. 1.0.0)   BUILD_NUMBER (integer, strictly increasing per upload)
# OPTIONAL ENV  DISCORD_INVITE_URL (default: the invite in docs/release/engage/coins-cotd.md)
#               I_CONFIRM_EXPANSION_ART_APPROVED=yes   REQUIRED for a prod build: expansion art/licence approval is unrecorded for
#                                                       62 cards (docs/release/expansion/OWNER-APPROVAL.md). The owner states it.
#               SKIP_CAP_SYNC=1  (build and guard the export only; for machines without the iOS toolchain)
#
# Usage:  APP_VERSION=1.0.0 BUILD_NUMBER=1 PROD_SUPABASE_URL=... PROD_SUPABASE_ANON_KEY=... bash scripts/release/build-ios-release.sh
set -euo pipefail

PROD_REF="vygiamigomwlvnwkryyl"
TEST_REF="vgjehmwcpavflbfhbbrp"
BUNDLE_ID="online.plantdex.app"
TARGET="${RELEASE_TARGET:-prod}"

die() { echo "release-build: ERROR: $*" >&2; exit 1; }
say() { echo "release-build: $*"; }

cd "$(cd "$(dirname "$0")/../.." && pwd)"
[ -f capacitor.config.ts ] && [ -d ios/App ] || die "run from a Plantdex checkout that has capacitor.config.ts and ios/App"

case "$TARGET" in
  prod)    REF="$PROD_REF"; OTHER_REF="$TEST_REF"; URL="${PROD_SUPABASE_URL:-}"; KEY="${PROD_SUPABASE_ANON_KEY:-}"; LABEL="PRODUCTION" ;;
  rc-test) REF="$TEST_REF"; OTHER_REF="$PROD_REF"; URL="${TEST_SUPABASE_URL:-}"; KEY="${TEST_SUPABASE_ANON_KEY:-}"; LABEL="RC-TEST" ;;
  *) die "RELEASE_TARGET must be prod or rc-test (got '$TARGET')" ;;
esac

# ── inputs ────────────────────────────────────────────────────────────────────
[ -n "$URL" ] || die "set ${TARGET/rc-test/TEST}_SUPABASE_URL (PROD_ for prod)"
[ -n "$KEY" ] || die "set the anon key env var for this target"
URL="${URL%/}"
[ "$URL" = "https://$REF.supabase.co" ] || die "URL must be exactly https://$REF.supabase.co for target $TARGET"
APP_VERSION="${APP_VERSION:-}"; BUILD_NUMBER="${BUILD_NUMBER:-}"
[[ "$APP_VERSION" =~ ^[0-9]+\.[0-9]+(\.[0-9]+)?$ ]] || die "APP_VERSION must look like 1.0.0"
[[ "$BUILD_NUMBER" =~ ^[0-9]+$ ]] || die "BUILD_NUMBER must be a positive integer"
DISCORD="${DISCORD_INVITE_URL:-https://discord.gg/WyTgVDgRH}"
[[ "$DISCORD" =~ ^https://discord\.(gg|com)/[A-Za-z0-9/_-]+$ ]] || die "DISCORD_INVITE_URL must be an https discord.gg invite"
if [ "$TARGET" = "prod" ] && [ "${I_CONFIRM_EXPANSION_ART_APPROVED:-}" != "yes" ]; then
  die "prod needs I_CONFIRM_EXPANSION_ART_APPROVED=yes (owner decision: art/licence unrecorded for 62 expansion cards)"
fi

# The key must be a CLIENT key for THIS project: a publishable key (sb_publishable_...) or a legacy anon JWT. A secret or
# service-role key in a client bundle would be a total compromise, so those are refused outright.
case "$KEY" in
  sb_secret_*) die "that is a secret key, not a publishable one. Refusing." ;;
  sb_publishable_*) ;;
  *.*.*) node -e '
    const [ref, key] = process.argv.slice(1);
    let p; try { p = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString("utf8")); } catch { console.error("key payload unreadable"); process.exit(1); }
    if (p.role !== "anon") { console.error("key role is " + JSON.stringify(p.role) + ", not anon. Refusing."); process.exit(1); }
    if (p.ref && p.ref !== ref) { console.error("key belongs to another project. Refusing."); process.exit(1); }
  ' "$REF" "$KEY" || die "anon key check failed" ;;
  *) die "unrecognised key format (expected sb_publishable_... or an anon JWT)" ;;
esac

say "target=$LABEL ref=$REF version=$APP_VERSION build=$BUILD_NUMBER bundle=$BUNDLE_ID"

# ── version bump (both configurations) ───────────────────────────────────────
PBX="ios/App/App.xcodeproj/project.pbxproj"
perl -pi -e "s/MARKETING_VERSION = [^;]+;/MARKETING_VERSION = $APP_VERSION;/; s/CURRENT_PROJECT_VERSION = [^;]+;/CURRENT_PROJECT_VERSION = $BUILD_NUMBER;/" "$PBX"
[ "$(grep -c "MARKETING_VERSION = $APP_VERSION;" "$PBX")" -eq 2 ] || die "MARKETING_VERSION not updated in both configurations"
[ "$(grep -c "CURRENT_PROJECT_VERSION = $BUILD_NUMBER;" "$PBX")" -eq 2 ] || die "CURRENT_PROJECT_VERSION not updated in both configurations"
[ "$(grep -c "PRODUCT_BUNDLE_IDENTIFIER = $BUNDLE_ID;" "$PBX")" -eq 2 ] || die "bundle identifier is not $BUNDLE_ID"
[ -f ios/App/App/PrivacyInfo.xcprivacy ] || die "ios/App/App/PrivacyInfo.xcprivacy is missing"
grep -q "PrivacyInfo.xcprivacy in Resources" "$PBX" || die "PrivacyInfo.xcprivacy is not in the target's Resources phase"
grep -q "NSCameraUsageDescription" ios/App/App/Info.plist || die "NSCameraUsageDescription missing"

# ── release flags ─────────────────────────────────────────────────────────────
# Everything not listed is UNSET, so a stray shell variable cannot leak a preview/QA/commerce/analytics setting into the app:
#   GITHUB_PAGES / SITE_DOMAIN : a base path or CNAME would break capacitor://localhost
#   PLAUSIBLE script id        : the app collects no analytics (see APP-STORE-PRIVACY.md)
#   STRIPE link / DECK_PRICE   : no checkout surface inside the binary (physical goods; owner may revisit)
#   *_PREVIEW                  : development previews
CLEAN=(-u GITHUB_PAGES -u SITE_DOMAIN -u NEXT_PUBLIC_PLAUSIBLE_SCRIPT_ID -u NEXT_PUBLIC_STRIPE_PAYMENT_LINK -u NEXT_PUBLIC_DECK_PRICE
       -u NEXT_PUBLIC_DONATE_URL -u NEXT_PUBLIC_HABITATS_PREVIEW -u NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW -u NEXT_PUBLIC_REFERENCE_PREVIEW
       -u NEXT_PUBLIC_EXPANSION_PILOT -u NEXT_PUBLIC_MULTI_REGION -u NEXT_PUBLIC_SCAN_AGREEMENT -u NEXT_PUBLIC_IDENTIFICATION_PROVIDER
       -u NEXT_PUBLIC_SITE_URL -u NEXT_PUBLIC_BASE_PATH -u NEXT_PUBLIC_SUPPORT_EMAIL)
# Support contact shown on /leaderboard and /privacy. The owner chose bboymont@gmail.com for the TEST/RC builds. PRODUCTION
# publishes no address until release approval: pass PROD_SUPPORT_EMAIL explicitly (empty means the link is hidden).
if [ "$TARGET" = "rc-test" ]; then SUPPORT="${TEST_SUPPORT_EMAIL:-bboymont@gmail.com}"; else SUPPORT="${PROD_SUPPORT_EMAIL:-}"; fi
FLAGS=(NEXT_PUBLIC_SUPPORT_EMAIL="$SUPPORT" NEXT_PUBLIC_SUPABASE_URL="$URL" NEXT_PUBLIC_SUPABASE_ANON_KEY="$KEY"
       NEXT_PUBLIC_EXPANSION=active NEXT_PUBLIC_CAMERA_CAPTURE=on NEXT_PUBLIC_SCAN_CONSENT=on NEXT_PUBLIC_CONFIRM_SCAN_RPC=on
       NEXT_PUBLIC_NATIVE_WRAPPER=on NEXT_PUBLIC_BOSS_FORMS=off NEXT_PUBLIC_DISCORD_INVITE_URL="$DISCORD")

# ── expansion art (staged for the build only, always removed afterwards) ──────
cleanup() { node scripts/expansion/stage-art.mjs --clean >/dev/null 2>&1 || true; }
trap cleanup EXIT
node scripts/expansion/stage-art.mjs

rm -rf out
say "next build (release flags) ..."
env "${CLEAN[@]}" "${FLAGS[@]}" npx next build >/tmp/plantdex-release-build.log 2>&1 || { tail -30 /tmp/plantdex-release-build.log; die "next build failed"; }
[ -d out/_next ] || die "no out/ produced"
cleanup

# ── guards on the export ──────────────────────────────────────────────────────
guard_dir() {
  local d="$1" bad=0
  # 1. the OTHER project's ref must not appear anywhere (a TEST build inside the App Store binary, or the reverse)
  if grep -rIl --exclude-dir=node_modules "$OTHER_REF" "$d" >/dev/null 2>&1; then echo "  FOUND other-project ref $OTHER_REF in:"; grep -rIl "$OTHER_REF" "$d" | head -5; bad=1; fi
  # 2. this project's ref must be present (the build really points where it should)
  grep -rIl "$REF" "$d" >/dev/null 2>&1 || { echo "  this target's ref $REF is NOT in the bundle"; bad=1; }
  # 3. test/QA/harness markers. Exact strings that exist only in fixtures, mocks and previews.
  for marker in "supabase.test" "fake-s5" "fake-s7" "SUPABASE_SERVICE_ROLE_KEY" "service_role" "test-expansion" "test-coin-payouts" "CAPACITOR_DEBUG=true"; do
    if grep -rIl -F -- "$marker" "$d" >/dev/null 2>&1; then echo "  FOUND marker '$marker' in:"; grep -rIlF -- "$marker" "$d" | head -3; bad=1; fi
  done
  # 4. routes that must not exist in a release export
  for route in quests/habitats-preview; do
    if [ -f "$d/$route/index.html" ] && ! grep -q "This page could not be found" "$d/$route/index.html"; then echo "  preview route present: $route"; bad=1; fi
  done
  return $bad
}
say "guarding out/ ..."
guard_dir out || die "export guard failed (see above)"
say "boss-form draft bank guard ..."
REQUIRE_BOSS_BUNDLE=1 npx vitest run src/lib/boss-form-bundle.test.ts >/tmp/plantdex-release-boss.log 2>&1 || { tail -20 /tmp/plantdex-release-boss.log; die "draft Boss Form questions found in the export"; }

if [ "${SKIP_CAP_SYNC:-}" = "1" ]; then say "SKIP_CAP_SYNC=1: export built and guarded; cap sync not run"; exit 0; fi

say "cap sync ios ..."
npx cap sync ios >/tmp/plantdex-release-sync.log 2>&1 || { tail -20 /tmp/plantdex-release-sync.log; die "cap sync failed"; }
say "guarding ios/App/App/public and capacitor.config.json ..."
guard_dir ios/App/App/public || die "iOS copy guard failed (see above)"
if grep -q '"url"' ios/App/App/capacitor.config.json; then die "capacitor.config.json names a server url; the app must ship its bundled export"; fi
if grep -q "aps-environment" -r ios/App/App 2>/dev/null; then die "push entitlement present; push is not part of V1"; fi

cat <<EOF
release-build: OK  [$LABEL]  $APP_VERSION ($BUILD_NUMBER)  $BUNDLE_ID
Next, on a Mac with Xcode (not done by this script):
  1. npx cap open ios ; Signing & Capabilities: choose the Team; bundle id stays $BUNDLE_ID
  2. Product > Destination > Any iOS Device (arm64); Product > Archive
  3. Organizer > Validate App, then Distribute App > App Store Connect (TestFlight first)
  4. The pbxproj version edit is a working-tree change: commit it on the release branch with the tag.
EOF
