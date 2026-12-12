# Heroes (15 sheets)

One sheet per race and class: `<race>_<class>.png`, races human, elf, dwarf, orc, emberkin and classes warden, pyro (Pyromancer), ranger.

**Layout:** 8 columns by 5 rows, each frame 400 by 440 pixels (3200 by 2200 in all), the same grid as your people sheets. `_template.png` shows the grid with labels.
- Row 1: idle, facing you (8 frames, a slow breath)
- Row 2: walk, facing you (8 frames)
- Row 3: attack (first 4 frames, the rest empty)
- Row 4: idle seen from behind
- Row 5: walk seen from behind

**Feet** sit at x 200, y 396 in every frame. The hero faces you; the game flips it for the other side.

**Leave out** the weapon, shield, bow and cape. The game keeps drawing those from the gear you equip, in the hero's hands, so they change when you pick up new gear. The hands are where the code art has them.

**One catch:** a painted body can't follow the creator's hair, skin, face and color choices. So the plan is to offer it as an extra "Painted look" choice in the creator, next to the drawn look that keeps every option. Want more than one painted look per race and class? Add `elf_ranger_2.png`, `elf_ranger_3.png` and so on.

`_all-heroes.png` shows all 15 side by side.

## In the game

The game reads these sheets through `sheets.json`. The copies here are half size (frames 200 x 220, feet at 100, 198) to keep the game light on phones; redraw at the full 400 x 440 and they get shrunk the same way. A hero shows its painted body when **Painted** is picked under Appearance > Body; weapons, shields and bows are drawn on top.
