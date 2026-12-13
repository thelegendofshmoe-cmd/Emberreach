# Heroes (23 painted so far)

One sheet per race and class: `<race>_<class>.png`, races human, elf, dwarf, orc and emberkin, classes warden, pyro (Pyromancer), ranger, druid, rogue, cleric and shaman.

**Layout:** 8 columns by 5 rows, each frame 400 by 440 pixels (3200 by 2200 in all), the same grid as your people sheets. `_template.png` shows the grid with labels.
- Row 1: idle, facing you (8 frames, a slow breath)
- Row 2: walk, facing you (8 frames)
- Row 3: attack (first 4 frames, the rest empty)
- Row 4: idle seen from behind
- Row 5: walk seen from behind

**Feet** sit at x 200, y 396 in every frame. The hero faces you; the game flips it for the other side.

**Leave out** the weapon, shield, bow and cape. The game keeps drawing those from the gear you equip, in the hero's hands, so they change when you pick up new gear. The hands are where the code art has them.

**Every hero wears its painted body.** The creator's hair, skin, face and color choices only apply to the old drawn body, which now shows only while a sheet loads or if one is missing, so the creator shows just the race when a painted body exists. Race and class pairs with no painted sheet yet (warden, pyromancer and ranger for most races) keep the drawn body and every creator option. Want more than one painted look per race and class? Add `elf_ranger_2.png`, `elf_ranger_3.png` and so on, and the creator offers Look 1, Look 2 and so on.


## In the game

The game reads these sheets through `sheets.json`. The copies here are half size (frames 200 x 220, feet at 100, 198) to keep the game light on phones; redraw at the full 400 x 440 and they get shrunk the same way. Weapons, shields and bows are drawn on top.

## Face pictures

Each painted hero can list a `face` picture in sheets.json, like `"face": "faces/elf_ranger.png"`.
It is the head and shoulders cut from the full size standing frame, 255 by 300, with the eyes a little above the middle.
The Face view in the Appearance editor and the race cards show it. Without one, the game cuts the face from the sheet itself.
