#!/usr/bin/env python3
"""Source, verify and ingest REFERENCE PHOTOGRAPHS for the regional plant guide (World > Garden "Look for These", World > Habitats, the plant detail page).

TWO STEPS, BECAUSE A HUMAN CHOOSES. The sandbox cannot reach api.inaturalist.org, so both run in Actions (`.github/workflows/reference-images.yml`):

  candidates   Search iNaturalist for a species: RESEARCH-GRADE observations only (the community agreed on the identification), the PHOTO's own licence CC0 or CC BY
               (never NC, never the observation's licence), big enough to resize. Writes one contact sheet and one JSON of provenance per species. SELECTS NOTHING.
  ingest       Given the chosen observation/photo pair for each role, RE-VERIFY it from the observation itself (species taxon, research grade, the photo's licence), download
               the large rendition, and write mobile-sized WebP derivatives plus the species-keyed manifest `src/data/reference-images.json`.

THE LICENCE TRAVELS WITH THE PHOTOGRAPH OR IT IS NOT USED: every manifest entry carries the observation URL, photo id, photographer, licence, licence URL, the original image URL and a
ready-to-print attribution line. Nothing is generated, drawn or borrowed from another species. A player's scan photographs are never read here and never stored with these.

    python3 scripts/reference_images.py candidates --species leonurus-cardiaca="Leonurus cardiaca" --out candidates
    python3 scripts/reference_images.py ingest --picks picks.json
    python3 scripts/reference_images.py --self-test
"""
from __future__ import annotations

import argparse
import io
import json
import pathlib
import sys
import urllib.request
from datetime import datetime, timezone

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import fetch_inat_photos as inat  # noqa: E402  (the existing, reviewed iNaturalist client)

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public" / "reference" / "regional"
MANIFEST = ROOT / "src" / "data" / "reference-images.json"
ROLES = ("whole_plant", "detail")
ALLOWED_LICENSES = ("cc0",)  # owner decision 2026-12-15: public-domain (CC0) photographs only, no attribution-bound licences
LICENSE_URL = {
    "cc0": "https://creativecommons.org/publicdomain/zero/1.0/",
    "cc-by": "https://creativecommons.org/licenses/by/4.0/",
}
LICENSE_NAME = {"cc0": "CC0 1.0", "cc-by": "CC BY 4.0"}
# Mobile derivatives: the whole-plant picture is shown about 330 CSS px wide, the close-up about 130; two-to-three times that is plenty.
MAX_WIDTH = {"whole_plant": 800, "detail": 480}
WEBP_QUALITY = 78


def fetch_bytes(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": inat.UA})
    with urllib.request.urlopen(request, timeout=90) as response:
        return response.read()


# ── derivatives ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def derive(data: bytes, role: str) -> tuple[bytes, int, int]:
    """Resize (never crop) to the role's mobile width and encode as WebP. Strips every metadata block, EXIF and its GPS included."""
    from PIL import Image, ImageOps

    image = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    width = MAX_WIDTH[role]
    if image.width > width:
        image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    out = io.BytesIO()
    image.save(out, "WEBP", quality=WEBP_QUALITY, method=6)  # no exif/icc/xmp kwargs: Pillow writes none
    return out.getvalue(), image.width, image.height


# ── manifest ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def load_manifest(path: pathlib.Path = MANIFEST) -> dict:
    if path.exists():
        return json.loads(path.read_text())
    return {
        "$comment": "Reference photographs for the regional plant guide, keyed by canonical species id. Written by scripts/reference_images.py; see docs/reference-images.md. Never hand-edit an entry's provenance.",
        "schema": 1,
        "species": {},
    }


def merge_entry(manifest: dict, species_id: str, scientific_name: str, image: dict) -> None:
    entry = manifest["species"].setdefault(species_id, {"scientificName": scientific_name, "images": []})
    entry["scientificName"] = scientific_name
    entry["images"] = [i for i in entry["images"] if i["role"] != image["role"]] + [image]
    entry["images"].sort(key=lambda i: ROLES.index(i["role"]))


def attribution_line(common: str, photographer: str | None, code: str, obs_url: str) -> str:
    who = photographer or "an iNaturalist contributor"
    if code == "cc0":
        return f"\"{common}\" photograph by {who}, shared under {LICENSE_NAME[code]} (no restrictions), via iNaturalist: {obs_url}"
    return f"\"{common}\" photograph by {who}, licensed {LICENSE_NAME[code]}, via iNaturalist: {obs_url}"


# ── verify one chosen photograph from its observation ─────────────────────────────────────────────────────────────────────────────────────────────
def verify_pick(scientific_name: str, obs_id: int, photo_id: int) -> dict:
    taxon = inat.resolve_taxon(scientific_name)
    if taxon is None:
        raise SystemExit(f"{scientific_name}: no exactly matching active species taxon on iNaturalist")
    answer = inat.get(f"{inat.API}/observations/{obs_id}") or {}
    results = answer.get("results") or []
    if not results:
        raise SystemExit(f"observation {obs_id} not found")
    obs = results[0]
    if (obs.get("taxon") or {}).get("id") != taxon["id"]:
        raise SystemExit(f"observation {obs_id} is not {scientific_name} any more (taxon changed)")
    if obs.get("quality_grade") != "research":
        raise SystemExit(f"observation {obs_id} is not research grade")
    photo = next((p for p in obs.get("photos", []) if p["id"] == photo_id), None)
    if photo is None:
        raise SystemExit(f"photo {photo_id} is not on observation {obs_id}")
    code = (photo.get("license_code") or "").lower()
    if code not in ALLOWED_LICENSES:
        raise SystemExit(f"photo {photo_id} licence {code!r} is not one of {ALLOWED_LICENSES}")
    return {"taxon": taxon, "obs": obs, "photo": photo, "code": code}


def ingest(picks: dict, public: pathlib.Path = PUBLIC, manifest_path: pathlib.Path = MANIFEST) -> None:
    manifest = load_manifest(manifest_path)
    for species_id, spec in picks.items():
        name = spec["scientificName"]
        common = spec["commonName"]
        seen: set[int] = set()
        for role in ROLES:
            choice = spec.get(role)
            if not choice:
                continue
            if choice["photoId"] in seen:
                raise SystemExit(f"{species_id}: the two roles must be two DISTINCT photographs")
            seen.add(choice["photoId"])
            ok = verify_pick(name, choice["observationId"], choice["photoId"])
            photo, obs, code = ok["photo"], ok["obs"], ok["code"]
            original = inat.photo_url(photo, "original") or inat.photo_url(photo, "large")
            data = None
            for size in ("large", "original", "medium"):  # large is plenty for a 800px derivative and far smaller to fetch
                url = inat.photo_url(photo, size)
                try:
                    data = fetch_bytes(url)
                    break
                except Exception as error:  # noqa: BLE001
                    print(f"  {species_id} {role} {size}: {error}", file=sys.stderr)
            if data is None:
                raise SystemExit(f"{species_id} {role}: could not download photo {choice['photoId']}")
            body, width, height = derive(data, role)
            target = public / species_id / f"{role}.webp"
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(body)
            obs_url = f"https://www.inaturalist.org/observations/{obs['id']}"
            # iNaturalist's own photo "attribution" for a CC0 photograph is the phrase "no rights reserved", which names nobody: the PERSON is the observation's user.
            user = obs.get("user") or {}
            photographer = (user.get("name") or user.get("login") or "").strip() or None
            merge_entry(
                manifest,
                species_id,
                name,
                {
                    "role": role,
                    "path": f"/reference/regional/{species_id}/{role}.webp",
                    "alt": choice["alt"],
                    "width": width,
                    "height": height,
                    "bytes": len(body),
                    "source": {"provider": "iNaturalist", "observationUrl": obs_url, "photoId": photo["id"], "originalUrl": original},
                    "photographer": photographer,
                    "license": LICENSE_NAME[code],
                    "licenseCode": code,
                    "licenseUrl": LICENSE_URL[code],
                    "attribution": attribution_line(common, photographer, code, obs_url),
                    "changesNote": f"Resized to {width}px wide and re-encoded as WebP; no crop, no colour change, metadata removed.",
                    "verification": {
                        "qualityGrade": obs.get("quality_grade"),
                        "taxonId": ok["taxon"]["id"],
                        "agreements": obs.get("num_identification_agreements"),
                        "disagreements": obs.get("num_identification_disagreements"),
                    },
                    "retrieved": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                },
            )
            print(f"  {species_id} {role}: {width}x{height} {len(body)} bytes ({LICENSE_NAME[code]}, {photographer})")
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")


# ── candidates (contact sheets) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
def contact_sheet(photos: list[dict], path: pathlib.Path) -> None:
    from PIL import Image, ImageDraw

    cell, cols = 260, 6
    rows = (len(photos) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * cell), (245, 238, 225))
    draw = ImageDraw.Draw(sheet)
    for i, photo in enumerate(photos):
        try:
            thumb = Image.open(io.BytesIO(fetch_bytes(photo["urls"]["medium"]))).convert("RGB")
        except Exception:  # noqa: BLE001
            continue
        thumb.thumbnail((cell - 8, cell - 8))
        x, y = (i % cols) * cell + 4, (i // cols) * cell + 4
        sheet.paste(thumb, (x, y))
        draw.rectangle((x, y, x + 34, y + 24), fill=(40, 20, 60))
        draw.text((x + 6, y + 5), str(i), fill=(255, 246, 231))
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path, "JPEG", quality=70)


def candidates(species: dict[str, str], out: pathlib.Path, want: int, licenses: tuple[str, ...]) -> None:
    for species_id, name in species.items():
        found = inat.harvest(name, licenses, want, min_edge=1000)
        photos = found["photos"]
        print(f"{species_id} ({name}): {len(photos)} candidates")
        for i, p in enumerate(photos):
            print(f"  [{i}] obs {p['observation_id']} photo {p['photo_id']} {p['license']} by {p['photographer']} {p['dimensions']} agree={p['identification_agreements']}")
        (out / species_id).mkdir(parents=True, exist_ok=True)
        (out / species_id / "candidates.json").write_text(json.dumps({"taxon": found["taxon"], "photos": photos}, indent=1))
        if photos:
            contact_sheet(photos, out / species_id / "sheet.jpg")


def self_test() -> None:
    from PIL import Image
    import tempfile

    big = Image.new("RGB", (2000, 1500), (60, 120, 50))
    buf = io.BytesIO()
    big.save(buf, "JPEG")
    body, w, h = derive(buf.getvalue(), "whole_plant")
    assert (w, h) == (800, 600), (w, h)
    body, w, h = derive(buf.getvalue(), "detail")
    assert (w, h) == (480, 360)
    assert body[:4] == b"RIFF" and b"EXIF" not in body
    manifest = {"schema": 1, "species": {}}
    merge_entry(manifest, "x", "X y", {"role": "detail"})
    merge_entry(manifest, "x", "X y", {"role": "whole_plant"})
    merge_entry(manifest, "x", "X y", {"role": "detail", "again": True})
    assert [i["role"] for i in manifest["species"]["x"]["images"]] == ["whole_plant", "detail"]
    assert manifest["species"]["x"]["images"][1].get("again")
    assert "CC BY 4.0" in attribution_line("Tulip", "Ann", "cc-by", "https://example.org/o/1")
    assert "Ann" in attribution_line("Tulip", "Ann", "cc0", "https://example.org/o/1")
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / "m.json"
        assert load_manifest(p)["species"] == {}
    print("self-test ok")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--self-test", action="store_true")
    sub = parser.add_subparsers(dest="cmd")
    c = sub.add_parser("candidates")
    c.add_argument("--species", nargs="+", required=True, help='id="Scientific name"')
    c.add_argument("--out", default="candidates")
    c.add_argument("--want", type=int, default=24)
    c.add_argument("--licenses", default="cc0")
    i = sub.add_parser("ingest")
    i.add_argument("--picks", required=True, help="JSON file: {speciesId: {scientificName, commonName, whole_plant: {observationId, photoId, alt}, detail: {...}}}")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    if args.cmd == "candidates":
        species = dict(s.split("=", 1) for s in args.species)
        candidates(species, pathlib.Path(args.out), args.want, tuple(args.licenses.split(",")))
    elif args.cmd == "ingest":
        ingest(json.loads(pathlib.Path(args.picks).read_text()))
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
