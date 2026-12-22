# Reproducing the Milestone A build

The playable build requires owner-held dependencies. Never commit them, publish a complete checkout, attach the package to an issue or fetch it from an unverified source. Use an authorized local copy and a fresh checkout. Keep the private manifest and package in owner-controlled storage separate from Git.

The package supplies 276 road tiles, the town index, the overview image and the score fragment. The loader inserts the fragment into the public audio template. Edit the tracked template for audio logic. Never commit the assembled module.

1. Check the requested revision and its approved input receipt. Install Node 24. In the checkout run `node tools/prepare-private.mjs "<absolute path to the approved private package>"` before using the launcher or development server.
2. The helper checks a SHA-256 pin, verifies a closed list of destinations and refuses links, path substitution and conflicting files. It makes no network calls. Missing or changed inputs require a verified matching package. Never bypass the check or reset a working tree. Identical inputs may be verified repeatedly.
3. Run `npm ci`, `npm audit`, `npm test` and `npm run build`. Confirm a clean Git status. Compare every output path and byte against the private build receipt. Match the Worker independently with the authorized operator. Keep credentials and generated outputs outside public commits.
4. Use disposable profiles for normal and isolated verification login tests in Chromium and WebKit. Exercise personal and practice worlds through upgrade, rollback and re-upgrade. Test controls, both looks, stairs, streaming, town travel, grove, music, labels and the full natural-clock defense. See [playtesting](playtesting/README.md).
5. Record the exact tree, input digest, toolchain and paired assets privately. Repeat on a fresh checkout after integration. A source change alone does not authorize deployment. Read [release gates](DEVELOPMENT-AND-QA-STANDARDS.md) before any activation.

For recovery keep the previous verified version with corresponding assets, operator receipts and immutable input package. Recheck each target and rollback through the approved operator only. Protect current sessions, ownership and newer saves. Never use a historical shared gate. Do not mark a candidate stable until the exact revision, release, data protection and acceptance evidence agree.

For the crafting branch, also run `node tools/prepare-crafting.mjs "<verified extracted v2 directory>"` before testing or building. The tool pins the four runtime inputs and verifies the original recipes. Keep the generated private JSON and the supplied archive outside Git.

For the installable web app, run `node tools/prepare-app-icons.mjs "<verified private icon directory>"` before building. Three optimized PNG icon sizes are pinned and installed locally under game/public. The original generated illustration and the three runtime PNGs are owner-controlled private inputs and must remain outside public Git history.

## Illustrated interface

After npm ci and before building, verify all 26 SHA256SUMS entries and run `node tools/prepare-interface.mjs "<verified private game screen root>"`. Keep the source, .work/interface.private.json and game/public/illustrated private. Confirm 20 WebP files. See [interface checks](playtesting/illustrated-interface.md).

## Opening v2

Extract the authorized v2 bundle and both nested artwork packages in private staging. Keep the source files intact. After restoring earlier dependencies, run `node tools/prepare-opening.mjs .work/op2` with the private staging directory as argument before building. Check the 71 generated entries against the private manifest. Never publish that manifest, the archive or generated images and recordings. Keep opening media behind the authenticated Worker.

## Broadcast supplement

After preparing opening v2, run `node tools/prepare-radio.mjs <private-supplement-directory>`. It verifies the ten inputs against the pinned manifest, derives private timed captions and adds seven unchanged WAVs to the verified opening set. Expect 78 files. Keep both packages, generated captions, runtime audio, receipts and captures private.

After radio preparation, run `node tools/prepare-compact.mjs <private-menus-v2-root> <private-game-screens-root>`. Use original extracted package roots containing SHA256SUMS. Verify 36 and 26 inputs, 81 private opening files and a clean index. The three derived WebP files contain parchment, component crops and matching approved station illustrations. Keep them guarded with the other opening assets. Use `node game/qa/compare-compact.mjs <private-menus-v2-root>` after both compact browser runs to generate private comparisons.

## Private item artwork

Keep the owner-provided 20-sheet ZIP, checklist, individual crops, private review catalog and derived art in authorized private staging. Copy the unchanged ZIP (named `Lantern-Bend-Icons-All-20-Sheets.zip`) into the staging directory. Use Python with Pillow 13.0.0, NumPy 2.2.5 and OpenCV 5.0.0; run `python tools/extract-item-artwork.py <private-stage>/Lantern-Bend-Icons-All-20-Sheets.zip <private-stage>` then, after compact preparation, `node tools/prepare-item-artwork.mjs <private-stage>`. The assembler verifies the pinned source and extraction manifest, all 313 transparent PNG checksums and unique approved cells. It produces five private WebP atlases and extends the private opening receipt from 81 to 86 entries. Ten questionable/incorrect source cells remain transparent and their existing icons render in the application. The public item map stores only existing IDs and zero-based accepted cell positions. Do not commit source images, crops, runtime atlases, private manifests or review evidence.
