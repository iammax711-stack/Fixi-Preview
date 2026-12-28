# Validation — Character Foundry 0.2

Performed December 27, 2026, America/Chicago.

| Check | Result | What was checked |
| --- | --- | --- |
| Module syntax | Passed | All original source modules parsed with Node |
| Automated suite | 17 tests passed | Identity/reference rules, part recipes, cache independence and mesh integration |
| Actual geometry assembly | Passed for all 32 starter recipes | GLTFLoader loaded the pinned geometry buffers and skin weights; all modules use the master bones |
| Rest rig compatibility | Passed | All outfit joints match their body's canonical rest transforms within 0.0002 matrix-element tolerance; a registered adapter handles the older source head |
| T-pose | Passed for all 32 recipes | Upper-arm-to-hand bone directions are horizontal |
| Skinned coordinates and bounds | Passed for all 32 recipes | All skinned vertices are finite; assembled height and arm span remain within the specified starter bounds |
| Pose restoration and reload | Passed | Mixed male body restored its original bounds after relaxed arms, reach, head turn, T-pose and reassembly |
| Cache ownership | Passed | Loaded instances own separate geometry, materials, skeletons and bones; changing a vertex does not change another instance |
| Reference invalidation | Passed | Changing a torso changes the visual key and rejects old references |
| 100 JSON save/reload cycles | Passed for each of 3 species templates | Profile, part recipe, approval and reference data preservation; this does not simulate 100 days of story images |
| Standalone packaging | Passed static checks | Scripts, styles and all used model/texture files are embedded |
| Visual seams, shading and clipping | Not checked in 0.2 | An actual browser visual review is still required |
| Browser startup and phone performance | Not checked in 0.2 | Installed Chromium wrapper has no executable; the browser installer was denied access to its download host |
| Live Perchance 0.2 deployment | Not performed | Exact current generator URL is pending; no live page was changed |
| Native AI, storage and GLB export in 0.2 | Not re-tested | Existing 0.1 implementation retained; previous validation does not certify this changed body pipeline |

Geometry integration tests omit material texture maps to run in Node. They exercise the actual assembly code and original model buffers. Passing these checks is not a substitute for inspecting actual rendered images.

This update is a reviewable source prototype. It is not the finished anime character creator. Proper anime facial assets, species anatomy, body shape morphs, texture-memory tuning and visual join validation remain required.
