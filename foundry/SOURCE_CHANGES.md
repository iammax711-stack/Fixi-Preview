# Source changes — 0.2 modular character library

The generator now selects authored body modules instead of relying on one full-body mesh. The screenshot supplied by the user shows a rudimentary body; the recovered 0.1 source already contained sculpted Quaternius bases. The exact live Perchance page was not available to establish why its renderer differs. This update changes the recovered source bundle, not that live page.

| File | Change |
| --- | --- |
| `src/parts.js` | Registered catalog of two head sources and sixteen clothed torso/arm/leg/foot pieces. Body families and part slots are explicit. Unregistered or incompatible recipes are rejected. |
| `src/asset-library.js` | Parsed model template cache, shared image loading and independent skeleton/geometry/material clones for each character instance. Failed loads can be retried. |
| `src/assembly.js` | Crops the sculpted donor head, applies its registered rest-rig adapter, checks outfit rest transforms, and binds all chosen body pieces to master bones. |
| `src/core.js` | Version 0.2 and character schema 2. Stores the part recipe and includes it in the visual identity. Old profile approvals cannot silently transfer to the new geometry. |
| `src/renderer.js` | Loads the assembled body, preserves outfit texture maps, recolors skin/hair materials, and reports chosen parts and rig checks in its inspection data. Existing fantasy construction shapes are retained. |
| `src/app.js`, `index.html` | Adds part selection controls. Apply uses the selected pieces and invalidates stale references through the existing core workflow. |
| `src/assets/parts/` | Actual CC0 meshes, buffers, textures and original license from Quaternius's free Standard modular pack. |
| `src/vendor/three/.../SkeletonUtils.js` | Pinned upstream Three.js rig-aware clone utility; original MIT license retained. |
| `tests/parts.test.mjs` | Catalog, incompatible recipes, asset dependencies, rest-rig checks and part-reference invalidation. |
| `tests/assembly.test.mjs` | Real glTF geometry integration for every starter recipe, T-pose, independent cache instances, pose restoration and reload. |

## Provenance

- Model author and primary pack information: https://quaternius.com/packs/modularcharacteroutfitsfantasy.html
- Base models: https://quaternius.com/packs/universalbasecharacters
- Modular meshes retrieved from the CC0 mirror at `Mesh2Motion/mesh2motion-assets`, commit `5f5b23426cca0de00093cd6ac81797cf95644278`, under `CC0-packs/Quaternius/Modular Character Outfits - Fantasy[Standard]/`. These pinned files have the older proportions compatible with the existing base sources; this build does not assume that a later pack update fits the same skeleton.
- Base and hair source assets are retained from the previous source bundle. Their original CC0 license remains in `src/assets/License_Standard.txt`.
- Three.js: https://github.com/mrdoob/three.js/tree/r180 and https://threejs.org/docs/pages/SkinnedMesh.html

The small anatomy adapter is specific to these known sources. It is not a general automatic retargeter for arbitrary models. Asset hashes in `assets-manifest.js` pin the delivered geometry and textures.
