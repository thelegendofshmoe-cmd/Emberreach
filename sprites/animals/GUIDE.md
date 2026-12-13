# Editing the animal sprites

Every animal in Emberreach is drawn by code. You can replace any of them with your own picture: draw a sheet on `originals/_template.png`, put it in this folder, and list it in `sheets.json`. Animals without a sheet keep the code-drawn art, so nothing changes until you add one.

## What's here

- The old code-drawn sheets were removed on Dec 13, 2026, once every animal had painted art. To get one back for editing, run the export below or take it from the repository's history.
- `originals/_template.png`: an empty grid with the labels, the ground line and the feet point in every frame.
- `originals/_pet-gear.png`: where pet collars, bandanas, bells, flowers and capes sit on each body shape.
- `sheets.json`: the list of sheets the game uses, with the size (`ppu`) and feet point set for each so the animals keep their in-game size. The sheets in this folder are half the size they were drawn at, which keeps the game light on phones.

## The files

Each color of an animal is its own sheet, because the colors are painted in.

| File | Animal |
| --- | --- |
| `boar`, `boar_1`, `boar_2` | Meadow Boar: Russet, Coal, Ginger |
| `wolf`, `wolf_1`, `wolf_2`, `wolf_3` | Timber Wolf: Gray, Black, Snow, Brown |
| `lynx`, `lynx_1`, `lynx_2` | Lynx: Tawny, Snow, Shadow |
| `spider`, `spider_1`, `spider_2` | Spider: Violet, Moss, Crimson |
| `lurker`, `lurker_1`, `lurker_2` | Lurker: Bog, Tidal, Ochre |
| `ironhide`, `duskmane`, `mirefang` | The rare boar, lynx and lurker |
| `greyjaw` | Old Greyjaw (the pack leader wolf) |
| `glimmerback` | Glimmerback (the crystal boar in the grotto) |
| `cellarspider` | Cellar Creeper (the inn cellar) |
| `grottospider` | Grotto Skitterer |
| `shade` | The shade (ghost) |
| `wisp` | Ash wisp |
| `rimewisp` | Rime wisp (the frosty wisp) |
| `glimmerwisp` | Glimmer Wisp (the grotto wisp) |
| `fenwisp` | Fen Wisp (the Mirelight marsh) |
| `tallstrider` | Meadow Tallstrider (southwest meadows, levels 1-2) |
| `bear` | Thornwood Bear (Whisperwood, levels 4-5) |
| `gryphon` | Crag Gryphon (northwest Whisperwood, levels 5-6) |
| `raptor` | Mire Raptor (the Mirefen, levels 6-7) |
| `brood` | Broodmother (story spider) |

Pets use the same sheets as the wild animal of the same color.

## The layout

- A sheet is a grid of **8 columns and 3 rows**. Each frame in the originals is **240 x 200 pixels**, so a sheet is 1920 x 600.
- **Row 1, idle:** 8 frames, one slow breath, about 2.9 seconds for the loop.
- **Row 2, walk:** 8 frames, one full stride, about half a second for the loop.
- **Row 3, attack:** 4 frames from the start of the bite or swipe to the end. It plays fast, in about 0.15 seconds, and the game also nudges the animal forward. Columns 5 to 8 of this row stay empty.
- **Facing right.** The game mirrors the picture when the animal walks left. There is no separate back view for animals.
- **Feet point:** pixel 120, 176 inside each frame (from the frame's top-left corner). That spot sits on the ground in the game. Keep the paws on the ground line through it.
- **Scale:** 4 pixels per game unit. The wolf is about 140 pixels long.
- Keep the background **transparent**.

### Fewer frames, or a bigger sheet

- The game counts the frames in each row from the left until it reaches an empty one. A 4-frame walk works: draw frames 1 to 4 and leave 5 to 8 empty.
- An empty walk row means the idle frames are used while walking. An empty attack row means no attack frames.
- **Any size works.** The game reads the frame size from the picture: the width divided by 8, the height divided by 3. Then it scales the frame so its height matches the game size, and puts the feet at the same share of the frame as in the originals (half way across, 88% of the way down). So a 3200 x 1320 sheet (400 x 440 frames) works with no settings, as long as the grid stays 8 x 3 and the paws stand on the same line in every frame.
- If your frames have the feet somewhere else, or you want the animal bigger or smaller than its frame, say so per sheet in `sheets.json`:
  - `"feet": [x, y]`: the feet point in pixels inside a frame.
  - `"ppu": 6`: pixels per game unit. Bigger means a smaller animal in the game. The default is the frame height divided by 50.
  - `"frame": [w, h]`: the frame size in pixels, if the sheet has extra space at the edges.

## Pet gear

Collars, bandanas, bells, flowers and capes are still drawn by the game on top of your picture, so don't paint them in. They sit at two points, the neck and the top of the head, shown in `_pet-gear.png` with their pixel positions. If your animal's neck or head ends up somewhere else, give the new spots in `sheets.json` (see below), measured in pixels on idle frame 1.

If your picture already wears one of these (the lynx's spiked collar, for example), add `"has": ["collar"]` to that animal in `sheets.json`, and the game won't draw a second collar over it. The other names are `bandana`, `bell`, `flowers` and `cape`.

The gear moves up and down with the same small bob as the original art: the body rises on walk frames 1 and 5 and sits lowest on frames 3 and 7. Keeping your animal's bob close to that keeps the gear in place.

## What the game adds

The game adds its own soft lighting, an outline glow on the lit side, the ground shadow and the hit flash, the same as for the code art. So draw the animal evenly lit.

Glows in a sheet are painted as normal color. The wisp's light halo in the code art is added as light on top of the ground, so in a sheet it will look like a soft colored cloud instead. You may want to keep glows small.

## Using your sheets

1. Save the edited PNG in this folder (`sprites/animals/`), with the same file name, for example `wolf.png`.
2. Add it to `sheets.json`:

```json
{
  "sheets": {
    "wolf": "wolf.png",
    "boar": { "file": "boar.png", "neck": [150, 122], "head": [158, 95] },
    "lynx": { "file": "lynx.png", "feet": [200, 400], "ppu": 7 }
  }
}
```

The name on the left is the animal (the file names in the table above). `neck`, `head`, `feet`, `ppu` and `frame` are all optional; `neck` and `head` are in pixels on idle frame 1.

One sheet can stand in for several colors: `"wolf_1": "wolf.png"` makes the black wolf use your gray wolf picture.

Or send the PNGs in the chat and I'll put them in and update the site.

## Re-exporting the originals

`tools/export-sheets.mjs` draws the code art into these sheets again:

```
npm i @napi-rs/canvas
node tools/export-sheets.mjs animals
node tools/export-sheets.mjs animals my-folder 400 440
```

The two numbers are the frame width and height (240 x 200 by default).
