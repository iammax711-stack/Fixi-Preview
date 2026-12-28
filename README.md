# Character Foundry

[Open the character creator](https://iammax711-stack.github.io/Fixi-Preview/).

The homepage now uses Character Foundry, a modular adult humanoid creator for A new game. It stores the exact selected parts, dimensions and colors and renders eight head views plus eight full-body T-pose views from the same master. Approved references are locked; changing the master requires a new review.

The starter library contains 16 clothed torso, arm, leg and footwear pieces across female and male body families, one sculpted head per family, and four hairstyles. It is a foundation for a larger creator. Polished anime facial assets and proper species-specific anatomy still require more work; demon and dragonfolk options retain construction geometry.

## Source

`index.html` is the GitHub Pages entry point. The portable Perchance source is in `foundry/`: use its `main.pjs`, its body-only `index.html`, and its `src/` tree together in Perchance. AI features use Perchance's native plugins and are disabled on this standalone site. Saved characters on this site use browser IndexedDB.

The build passed 17 automated checks. Live Perchance checks covered both body families, matching 16-view sets, pose restoration, a 15 MB rigged GLB export, and a phone-width layout.

Run `npm --prefix foundry test` for the identity, recipe and geometry checks. See `foundry/VALIDATION.md` for the measured test scope and `foundry/MODULAR_PARTS.md` for the anatomical library contract.

Original Character Foundry integration is MIT. Three.js and Quaternius model licenses are retained in the source tree.

The previous Fixi homepage is recoverable at commit `60a59666bcaf3ac1336729ee755bce1ad202a71a`. Existing legacy model files remain in this repository; the new creator does not load them.
