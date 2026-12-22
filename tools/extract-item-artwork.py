"""Extract individual transparent PNG objects from the owner's private sheets.
Run with Pillow, NumPy and OpenCV; no original image is modified."""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile

import cv2
import numpy as np
from PIL import Image


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def rectangle_gap(a, b):
    ax, ay, aw, ah = a[:4]
    bx, by, bw, bh = b[:4]
    dx = max(0, ax - bx - bw, bx - ax - aw)
    dy = max(0, ay - by - bh, by - ay - ah)
    return float(np.hypot(dx, dy))


def extract_sheet(source, sheet, destination, offset):
    im = Image.open(source)
    if im.size != (2048, 2048) or im.mode != "RGBA":
        raise ValueError(f"Invalid transparent sheet {sheet}")
    pixels = np.asarray(im)
    count, labels, stats, centers = cv2.connectedComponentsWithStats(
        (pixels[:, :, 3] > 0).astype(np.uint8), 8
    )
    rows = [4, 4, 1] if sheet == 20 else [4, 4, 4, 4]
    expected = sum(rows)
    roots = sorted(range(1, count), key=lambda j: int(stats[j, 4]), reverse=True)[:expected]
    if len(roots) != expected or min(stats[j, 4] for j in roots) < 15000:
        raise ValueError(f"Unexpected foreground grouping on sheet {sheet}")

    # Locate the actual objects by transparent connected components, order
    # their centers by row and then left-to-right, and keep detached parts
    # (for example sugar grains or droplets) with the nearest object.
    by_height = sorted(roots, key=lambda j: centers[j, 1])
    ordered = []
    start = 0
    for length in rows:
        row = by_height[start:start + length]
        if start and min(centers[j, 1] for j in row) - max(
            centers[j, 1] for j in by_height[:start]
        ) < 100:
            raise ValueError(f"Ambiguous row separation on sheet {sheet}")
        ordered.extend(sorted(row, key=lambda j: centers[j, 0]))
        start += length

    groups = {j: [j] for j in roots}
    discarded = []
    for component in range(1, count):
        if component in groups:
            continue
        closest = min(roots, key=lambda j: (
            rectangle_gap(stats[j], stats[component]),
            float(np.linalg.norm(centers[j] - centers[component])),
        ))
        distance = rectangle_gap(stats[closest], stats[component])
        # Discard only isolated specks smaller than thirteen pixels. All
        # significant detached parts stay intact for visual review.
        if stats[component, 4] <= 12 and distance > 8:
            discarded.append({"box": list(map(int, stats[component, :4])),
                              "pixels": int(stats[component, 4])})
        else:
            groups[closest].append(component)

    entries = []
    owned = np.zeros(labels.shape, dtype=np.uint8)
    for local, primary in enumerate(ordered):
        parts = groups[primary]
        mask = np.isin(labels, parts)
        if np.any(owned[mask]):
            raise ValueError("Multiple artwork assignments")
        owned[mask] = 1
        yy, xx = np.where(mask)
        x0, y0, x1, y1 = int(xx.min()), int(yy.min()), int(xx.max())+1, int(yy.max())+1
        crop = pixels[y0:y1, x0:x1].copy()
        crop[~mask[y0:y1, x0:x1]] = 0
        idx = offset + local + 1
        file = destination / f"{idx:03d}.png"
        Image.fromarray(crop, "RGBA").save(file, compress_level=9)
        entries.append({
            "index": idx, "sheet": sheet, "position": local+1,
            "box": [x0, y0, x1, y1], "parts": len(parts),
            "alpha_pixels": int(mask.sum()), "sha256": sha256(file.read_bytes()),
            "crosses_grid": (x0//512 != (x1-1)//512 or y0//512 != (y1-1)//512),
            "touches_sheet_edge": x0 == 0 or y0 == 0 or x1 == 2048 or y1 == 2048,
        })
    assert int(owned.sum()) + sum(d["pixels"] for d in discarded) == np.count_nonzero(pixels[:,:,3])
    return entries, discarded


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("archive", type=Path)
    parser.add_argument("private_output", type=Path)
    args = parser.parse_args()
    sheets, extracted = args.private_output/"sheets", args.private_output/"extracted"
    sheets.mkdir(parents=True, exist_ok=True)
    extracted.mkdir(parents=True, exist_ok=True)
    expected = [f"Lantern-Bend-Icons-Sheet-{i:02d}-2048.png" for i in range(1, 21)]
    entries, removals, original_hashes = [], [], {}
    with zipfile.ZipFile(args.archive) as archive:
        if archive.namelist() != expected or archive.testzip() is not None:
            raise ValueError("ZIP did not contain exactly the expected 20 valid PNGs")
        for sheet, name in enumerate(expected, 1):
            image = archive.read(name)
            source = sheets/name
            if source.exists():
                if source.read_bytes() != image:
                    raise ValueError(f"Source sheet would be overwritten: {name}")
            else:
                source.write_bytes(image)
            original_hashes[name] = sha256(image)
            result, discarded = extract_sheet(source, sheet, extracted, len(entries))
            entries.extend(result)
            removals.extend({"sheet": sheet, **d} for d in discarded)
    assert len(entries) == 313
    manifest = {"version": 1, "archive_sha256": sha256(args.archive.read_bytes()),
                "originals": original_hashes, "entries": entries, "discarded_specks": removals}
    (args.private_output/"extraction.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Extracted {len(entries)} transparent objects; {sum(x['crosses_grid'] for x in entries)} crossed nominal boundaries, "
          f"{sum(x['touches_sheet_edge'] for x in entries)} touched a sheet edge; {len(removals)} isolated specks discarded.")


if __name__ == "__main__":
    main()
