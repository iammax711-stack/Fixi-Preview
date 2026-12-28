# Story Foundry 0.3 — workflow foundation

The site opens on **Cast → Story → Read**. Each character has a permanent ID, a design version, independent body/face/surface/wardrobe/personality stage seeds, saved GLB production assets and a sixteen-view reference set. Species and anatomy descriptions are freeform. Approved baselines are immutable. Revisions preserve the character ID and create a new design ID; earlier scenes retain their original designs.

Scenes store prose, story day and cast design references. Dated events record changes such as outfits, injuries, relationships and knowledge, without overwriting baseline geometry or seeds. Writing remains available when artwork is missing. Only reviewed scene images enter the reader. Changes to a scene, cast or effective state invalidate affected illustration reviews.

## Current scope

This is a working record, reference and reading workflow, **not a finished anatomical model generator or geometry-preserving AI renderer**. Uploaded combined face/body GLBs and optional separate face GLBs are validated and stored, not re-sculpted or clothed. Imported PNG/JPEG/WebP artwork retains its exact bytes and content digest. Sixteen-view approval records human review; it does not automatically detect incorrect anatomy or a mismatched face.

The master seed gives stable independent stage seeds. The UI stores actual descriptions and assets; a seed alone does not generate or reconstruct a mesh. Manual profile creation works on GitHub. AI profile drafting and story continuation use Perchance's native ai-text-plugin in that host. GitHub Pages does not provide an AI backend. Long-story memory retrieval and automated narrative review remain future work; this build sends the saved context to the native writing adapter.

The official [Perchance image plugin source](https://perchance.org/text-to-image-plugin#edit), inspected December 28, 2026, main.pjs lines 682–684, describes referenceImage as disabled server-side. This build does not assume that it can paint over a locked anatomical base. A genuinely reference-conditioned renderer remains a separate integration and testing task. No external generator is silently substituted.

The earlier modular creator remains at [model-lab.html](../model-lab.html). Model files and prior Git history are retained. Existing Foundry storage is separate from the new story database; older character approvals are not automatically migrated.

## Compile and expand

Use Node 22 or later and Python 3. The story workflow has no npm dependencies.

```sh
npm test
npm run build
```

The build writes the root homepage, a distributable site in dist/, and story/perchance-source.zip. The ZIP contains native main.pjs, index.html and src/ files for Perchance. GitHub Actions checks continuity, rebuilds and uploads dist/ as an artifact. The existing GitHub Pages publisher continues serving the repository homepage.

| Module | Responsibility |
| --- | --- |
| src/core.js | Seed recipe, canonical designs, approvals, scene references, dated events and verified import |
| src/storage.js | Separate device-local project database |
| src/app.js | Cast workflow, reference/model uploads, authoring, native AI writing adapter and reader |
| src/style.css | Responsive studio interface |
| page.html | Shared interface source for GitHub and Perchance |
| test/core.test.js | Seeds, baseline integrity, Day 1–100 state, artwork review and save/import checks |

Projects and assets stay in the browser unless exported. Repository code is public. Export projects for backup and transfer; saved projects can also be reopened from the menu. This browser build limits individual uploads to 64 MB and project imports to 192 MB. These are explicit implementation bounds, not a promise of unlimited storage or model context.

Next production milestone: a neutral anatomical master, separate wardrobe layers, matched facial references, and a renderer that demonstrably preserves them across poses and clothing. Generated prose and new artwork still need continuity review.
