# Story workflow validation — December 28, 2026

## Automated and build

15 core tests pass under Node 24.24.0. They cover independent seed compatibility, permanent IDs, locked design records, Day 1–100 events, idempotent state changes, earlier scene design references, artwork review invalidation and 100 JSON save/import cycles. Import checks verify embedded asset bytes, GLB containers, seed recipes and approved records. The test images and model are integrity fixtures; they are not a visual consistency evaluation.

The GitHub Actions checks/build run for preflight commit c4238535becc419dc6c68e208edbb99f31ffa17a completed successfully. It ran the tests, built the site and portable Perchance tree, verified the committed generated outputs and uploaded a build artifact. The build uses plain ES modules with no package dependencies for the story interface.

## Live Perchance preview

Loaded the staged source into a separate fresh blank-editor draft, preserving the earlier Foundry draft. No new public Perchance generator was published.

- The app reached Ready with no reported Perchance, JavaScript syntax or runtime console errors.
- A disposable verification character saved its permanent ID, master seed 8127 and expected face-stage seed 1769041575.
- All five profile stages saved. Sixteen reference upload slots appeared. Approval remained disabled while the reference set was incomplete.
- A Day 100 scene retained the character's design ID, master seed, body description, face description and personality in its continuity packet.
- The native AI continuation call returned a short passage and saved it as a draft. This proves the writing adapter works; it does not prove automatic narrative consistency.
- The reader showed the saved passage and displayed artwork pending, with zero character/scene images while no scene art was approved.
- At a 390×844 preview viewport, document and body scrollWidth were 375 pixels: no horizontal overflow. The desktop layout and mobile reader were visually inspected.

The final presentation update adds left-aligned Perchance styling, readable button text, streaming/loading controls and a compact reading view. The production page must also be verified after deployment.

## What is not certified

No anatomical master was generated, no skin/clothing overlay pipeline was implemented, and no AI illustration was certified as an exact character match. The new workflow stores imported production masters and reviewed artwork. The official native image plugin's reference-image path was inspected separately and is described by its source as inactive server-side. Human review remains necessary for new prose and artwork.
