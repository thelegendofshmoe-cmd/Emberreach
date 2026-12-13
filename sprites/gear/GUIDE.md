# Gear (31 pictures)

All at 16 pixels per figure unit, drawn upright. The game rotates and swings them in the hand.

**Weapons:** sword, axe, club, staff, wand, bow. `sword.png` is the common look; `sword_2.png`, `sword_3.png`, `sword_4.png` are uncommon, rare and epic. If you only redraw `sword.png`, every rarity uses it.

| File | Size (px) | Grip point (px) |
|---|---|---|
| sword | 192 x 448 | 96, 352 |
| axe | 256 x 416 | 80, 352 |
| club | 128 x 288 | 64, 240 |
| staff | 160 x 528 | 80, 448 |
| wand | 96 x 208 | 48, 160 |
| bow | 192 x 480 | 128, 256 |

`bow.png` is cut from the painted bow icon (`it_bow`) with the string taken off, and serves every rarity until a painted held bow is drawn.

The grip point is where the hand holds it; keep the handle there. The rare and epic glow, the staff and wand light and the bow string stay animated in code, so leave the bow string off and keep the glow faint.

**Shields:** `shield.png` (the painted front) and `shield_back.png` (the wooden back), 179 x 230, centered.

**Pet gear:** `pet_collar`, `pet_bandana`, `pet_bell`, `pet_flowers`, `pet_cape`. They sit on any animal at the neck (flowers at the top of the head); `_pet-gear-on-animals.png` shows where. Paint them in **light tones**: the game colors them with the color the player picks. For an item in fixed colors, add a copy per color, `pet_bell_c0.png` to `pet_bell_c7.png`, in the order of the color swatches.

## In the game

The game reads every picture listed in `art.json` in this folder. Anything left out keeps the art drawn in code.
