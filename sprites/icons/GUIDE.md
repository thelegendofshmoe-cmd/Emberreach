# Redrawn icons

Put a redrawn icon in this folder and list it in `icons.json`, like this:

```json
{
  "icons": {
    "ab_fire": "ab_fire.png",
    "it_sword": "it_sword.png"
  }
}
```

- Any icon not listed keeps the one the game draws in code.
- Pictures are square PNGs. 256x256 is the size the export uses; any square size works.
- Ability icons (`ab_...`) show inside a circle on the action bar, so keep the picture inside the inner guide circle of `_template-ability-256.png`.
- Item icons (`it_...`) are one picture per kind (sword, axe, staff, wand, bow, head, chest, hands, legs, trinket, junk). The slot border already shows the rarity colour. To give one rarity its own picture, add a key with the rarity number: `it_sword_4` for epic swords (0 poor, 1 common, 2 uncommon, 3 rare, 4 epic).
- Run `node tools/export-icons.mjs <folder>` to export the current code-drawn icons.
