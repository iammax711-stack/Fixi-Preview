# Story Foundry

[Open the story workspace](https://iammax711-stack.github.io/Fixi-Preview/).

The homepage now uses **Cast → Story → Read**: create permanent character records, save master seed recipes and face/body references, write scenes linked to exact character designs, and read the story with approved illustrations. Custom species and anatomy descriptions are freeform. Dated changes preserve the baseline and earlier scene versions.

This 0.3 build is the workflow foundation. It stores imported production models and reference artwork; it does not yet generate anatomical bases or paint new clothing over a locked model. AI profile drafting and story continuation run in the native Perchance edition. Manual authoring and the reference workflow work on GitHub. See [the scope and source modules](story/README.md).

## Compile

Requires Node 22+ and Python 3, with no npm dependencies for the story workflow.

```sh
npm test
npm run build
```

GitHub Actions runs continuity checks, rebuilds and uploads the compiled site and Perchance source as an artifact. The root page is generated from story/page.html and story/src/. Edit those sources, then rebuild. The build also produces [the portable Perchance source ZIP](story/perchance-source.zip).

The earlier Character Foundry model editor remains available as [production tools](https://iammax711-stack.github.io/Fixi-Preview/model-lab.html). Earlier model files and repository history remain intact. Existing Foundry character saves are not automatically migrated into story projects.

Story projects and their uploaded assets are saved on the device. Export them for backup and transfer. Project code is public; local cast and story data is not uploaded to GitHub by the app.
