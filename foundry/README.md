# Character Foundry 0.2 — modular parts prototype

A source update for **A new game**. This build assembles sculpted, skinned meshes from a registered parts library. It preserves the chosen part IDs, catalog revision, asset revision, colors and proportions in the character record. Story generation remains outside this creator.

## What is included

| Component | Included |
| --- | --- |
| Heads | One sculpted source head per adult female/male body family |
| Torso, arm, leg and foot pieces | Peasant and Ranger alternatives in each family: 16 pieces total |
| Hair | Four existing reusable hairstyles |
| Starter combinations | 16 per body family; 32 total before hair and saved parameter variation |
| Identity | Part recipe, asset version, dimensions, colors, species template and permanent ID |
| References | Existing 8 head + 8 body T-pose reference workflow and approval locking |

The arms are paired meshes that include hands; footwear is bundled with feet. These are clothed body modules, not a complete library of independent bare anatomical limbs. The two heads are sourced from the included full-body bases and cropped below the neck. Their original skin weights and bind matrices are retained. A registered adapter brings the older head donor into the corresponding modular body rest rig.

This is an assembly foundation. It does not yet provide polished anime faces, facial morphs, every body shape, arbitrary head swaps, species-specific dragon heads, separate left/right limb selection, facial animation, or arbitrary imported GLB compatibility. Human, demon and dragonfolk construction templates currently share the same humanoid kit. Existing fantasy appendages are still rough construction geometry.

## Open or install

The separately supplied **Character_Foundry_v0_2.html** embeds the scripts, models and textures. It is about 37 MB because the authored textures are included. A browser with WebGL is required. Standalone storage uses IndexedDB. Native Perchance AI buttons are available only in Perchance.

For Perchance, keep `main.pjs`, `index.html` and the `src/` tree at their current relative paths in the persistent generator file tree. The HTML panel uses the small `index.html` body. Do not paste the large standalone HTML into the editor panel.

The previous 0.1 source was tested in a live Perchance draft. **This 0.2 update was loaded and visually tested in the existing Perchance draft on December 28, 2026.** The public GitHub Pages entry point is https://iammax711-stack.github.io/Fixi-Preview/. No new public Perchance generator was published in this update. The generic Perchance image-generator URL supplied by the user does not share the phone's unsaved creator edit.

## Use

Choose a body family and generate a master. Select torso, arms, legs and feet under Body parts, then Apply appearance. Render all sixteen references, inspect the joins and appearance in every view, and approve the baseline only when satisfied. Save and export the character JSON. A part change invalidates the previous reference set. An approved character needs an independent variant before edits.

The preview is not a quality certification. The automated geometry checks do not prove that clothing never clips or that a neck seam is visually invisible.

## Compatibility and existing characters

Only registered parts from the selected body family may be combined. The loader checks rest transforms before sharing the master bones. Cached originals are cloned so one character's edits cannot alter another's source geometry, materials or skeleton.

Version 0.1 character files retain their old creator and asset bundle. They cannot inherit approval in this version: the assembled body and identity schema have changed. There is no automatic migration in this prototype.

## Development

`npm test` runs 17 tests, including actual glTF geometry integration for all 32 starter recipes. Node integration tests omit textures and GPU rendering; they load the actual geometry buffers, skeletons and skin weights. `python3 build-preview.py` creates the standalone HTML with esbuild 0.25.10. The native source uses ES modules and the pinned Three.js 0.180.0 runtime.

See `VALIDATION.md`, `SOURCE_CHANGES.md` and `MODULAR_PARTS.md` for the measured scope and remaining work. All third-party licenses are retained. Original integration code is MIT; the included Quaternius models are CC0.
