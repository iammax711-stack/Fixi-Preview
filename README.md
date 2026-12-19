# Fixi Preview

[Open the body customizer](https://iammax711-stack.github.io/Fixi-Preview/).

Five body controls adjust the waist, hips, shoulders, thighs and calves. Four additional controls adjust breast size, upper fullness, lift and spacing. Personal presets are loaded into the browser instead of being included in the public source. The viewer remembers the loaded starting shape and subsequent adjustments on that device; Reset returns to the loaded starting shape.

Use Full body, Chest front and Chest side to inspect the result. Save preset downloads all nine values as JSON; Load preset also accepts the earlier five-control files. A saved preset stores settings, rather than exporting a new mesh. Preset links use a client-side URL fragment, which is removed after loading; loading and saving presets do not send their values to a server.

The original model remains embedded in `Fixi_OneFile_Customizer (1).html`. The viewer loads those exact bytes and adds smooth symmetric chest targets at runtime, including normal adjustments. The sculpted head, arms, back and lower body receive no new breast deformation. New breast controls at zero retain the original surface. These are static preview controls; rigged deformation is a separate task.

Geometry checks covered the supplied body preset with all 16 combinations of the breast slider endpoints, plus the unchanged and a moderate example. No new collapsed or reversed triangles were found, and vertices outside the chest edit stayed exactly fixed. The check results are in `checks/breast-shapes.json`.
