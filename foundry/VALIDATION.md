# Validation — Character Foundry 0.2

Source geometry checks performed December 27, 2026. Live browser checks completed December 28, 2026, America/Chicago.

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
| Visual body joins | Reviewed in 0.2 | Front, side and back of the female Ranger body; a Ranger/Peasant footwear mix; and the male Ranger body render connected limbs. This is not exhaustive clipping certification for every pose and outfit combination |
| Live browser startup and layout | Passed | Perchance loaded the immutable GitHub preview source without reported syntax or runtime errors. At 390 × 844 CSS pixels, document scroll width was 375 pixels and the viewport was 349 × 380. Phone hardware performance was not benchmarked |
| Live Perchance 0.2 preview | Passed | Existing draft updated to the GitHub-pinned 0.2 source. Both body families rendered. This draft is not a newly published Perchance generator |
| Actual 0.2 reference rendering | Passed | Both female and male masters produced 16 views with matching visual keys. Editing footwear cleared the prior references; approval stayed disabled pending explicit review |
| Actual 0.2 pose restoration | Passed | Relaxed arms, reach, head turn and T-pose preserved identity and restored a verified horizontal T-pose |
| Actual 0.2 GLB export | Passed | Export contained 15,243,320 bytes, 12 meshes and 11 skins with a valid GLB header |
| Native AI and browser storage in 0.2 | Not re-tested | Existing 0.1 implementation retained; no AI candidate was used as an approved baseline |

Geometry integration tests omit material texture maps to run in Node. They exercise the actual assembly code and original model buffers. The later browser checks inspected actual rendered textured meshes; only the combinations and poses listed above were reviewed visually.

This update is a working source prototype. It is not the finished anime character creator. Proper anime facial assets, species anatomy, body shape morphs, texture-memory tuning and broader visual join validation remain required.
