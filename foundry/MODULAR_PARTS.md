# Building the character parts library

Use authored sculpted geometry with a shared visual standard: restrained anime proportions, coherent facial anatomy, shaped hands and feet, consistent line treatment and a fixed cel-shading palette. Storing primitives in a catalog would preserve their simplicity. The source parts themselves have to meet the appearance target.

A character should save the exact library recipe and its final master. New views and poses are rendered from that same assembled model; they are not newly imagined from a description.

## Part contract

| Requirement | Why it matters |
| --- | --- |
| Versioned ID and asset hash | Updating a catalog must not silently alter an existing character |
| Body family and slot | Keeps incompatible proportions and attachment types apart |
| Meter units, forward direction and T-pose | Ensures views, skeletons and reference framing agree |
| Shared skeleton or explicitly tested adapter | Keeps joints and deformations aligned |
| Matching boundary loops, weights and normals | Avoids cracks and lighting seams when anatomy modules are mixed |
| UV layout and a skin/marking mask | Keeps tones, scars, tattoos and scales aligned across views and parts |
| Proportion and morph limits | Keeps hands, clothing and appendages attached while body shape changes |
| Bounds and clothing visibility mask | Prevents body surfaces showing through garments and supports framing |
| Expression and deformation checks | Verifies the part in movement as well as in a T-pose |
| Included license and source revision | Allows the models to be retained, changed and delivered with the creator |

## Build order

1. Finish one visually acceptable humanoid family with several sculpted head shapes and continuous body proportions. Validate neutral head angles, T-pose, relaxed arms, elbow bends and a reach.
2. Add face morphs and bounded body shape controls before duplicating dozens of nearly identical limbs. Use separate modules for meaningful anatomical differences: hands versus claws, human feet versus digitigrade feet, human versus dragon heads.
3. Author standard neck, shoulder, wrist, waist and ankle boundaries for anatomical swaps. The current clothed modules conceal boundaries and do not yet provide these interchangeable bare-anatomy loops.
4. Add demon and dragonfolk kits with actual species-specific heads, hands, feet, horns, wings and tails. A full quadruped dragon needs its own body family and rig; it cannot use the humanoid T-pose contract unchanged.
5. Add clothing to validated body families with the corresponding body masks and morph fitting. Keep wardrobe changes versioned separately from physical identity when that separation is implemented.
6. Approve a character only after inspecting its complete reference set. Keep its exact master and catalog revision available for all subsequent renders.

The first source update demonstrates compatible assembly with 16 clothed body modules, two source heads and four hairstyles. It does not yet populate the full anatomical cache above. The next visual milestone is an acceptable head/body family, followed by its complete sixteen-view review. More modules should be added only after that quality target is established.
