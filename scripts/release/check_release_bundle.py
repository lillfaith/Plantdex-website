#!/usr/bin/env python3
"""Audit a built web bundle (out/ or ios/App/App/public) before it is allowed to become a release candidate.

Fails (exit 1) on anything that must never ship in the PRODUCTION iOS build (feature flags are NOT visible in a built bundle, so they are enforced by
build-ios-release.sh, which refuses test flags in the environment and takes every release flag from release/flags.production.env):
  - the TEST Supabase project ref,
  - a service-role key or the word service_role in shipped JS,
and on a bundle that does not point at the production project. Prints counts only: it never prints a key or a long string from the bundle.

usage: check_release_bundle.py <dir> [--prod-ref REF] [--test-ref REF]
"""
import argparse
import pathlib
import re
import sys

PROD_REF_DEFAULT = "vygiamigomwlvnwkryyl"
TEST_REF_DEFAULT = "vgjehmwcpavflbfhbbrp"
TEXT_SUFFIXES = {".js", ".html", ".txt", ".json", ".css", ".map", ".xml", ".plist", ".webmanifest"}


def scan(root: pathlib.Path, prod_ref: str, test_ref: str) -> tuple[list[str], dict[str, int]]:
    problems: list[str] = []
    counts = {"files": 0, "prod_ref_files": 0}
    forbidden = {
        "the TEST Supabase project ref": test_ref,
        "a service-role key marker": "service_role",
    }
    jwt = re.compile(r"eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}")
    for path in sorted(root.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        counts["files"] += 1
        text = path.read_text(errors="ignore")
        if prod_ref in text:
            counts["prod_ref_files"] += 1
        for label, needle in forbidden.items():
            if needle in text:
                problems.append(f"{label} appears in {path.relative_to(root)}")
        for match in jwt.finditer(text):
            payload = match.group(0).split(".")[1]
            padded = payload + "=" * (-len(payload) % 4)
            try:
                import base64, json
                role = json.loads(base64.urlsafe_b64decode(padded)).get("role")
            except Exception:
                continue
            if role not in (None, "anon"):
                problems.append(f"a JWT with role {role!r} appears in {path.relative_to(root)}")
    if counts["files"] < 50:
        problems.append(f"only {counts['files']} text files found: is this the built export?")
    if counts["prod_ref_files"] == 0:
        problems.append("the production Supabase project ref does not appear anywhere: the bundle would run without accounts or would point elsewhere")
    return problems, counts


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("dir")
    parser.add_argument("--prod-ref", default=PROD_REF_DEFAULT)
    parser.add_argument("--test-ref", default=TEST_REF_DEFAULT)
    args = parser.parse_args()
    root = pathlib.Path(args.dir)
    if not root.is_dir():
        print(f"not a directory: {root}")
        return 2
    problems, counts = scan(root, args.prod_ref, args.test_ref)
    print(f"scanned {counts['files']} text files; production ref in {counts['prod_ref_files']}")
    for line in problems:
        print("FAIL:", line)
    print("RELEASE BUNDLE CHECK:", "FAILED" if problems else "passed")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
