# Editing the townsfolk and enemy sprites

Every person in Emberreach, friend or foe, is drawn by code. You can replace any of them with your own picture: draw a sheet on `originals/_template.png`, put it in this folder, and list it in `sheets.json`. Anyone without a sheet keeps the code-drawn art, so nothing changes until you add one.

The heroes you play (and their class looks) aren't in here; they're built from the character creator.

## What's here

- The old code-drawn sheets were removed on Dec 13, 2026, once the townsfolk and enemies had painted art. The Ghost of Grell, the Pale Wight and the Rimeheart are still drawn by code. To get one back for editing, run the export below or take it from the repository's history.
- `originals/_template.png`: an empty grid with the labels, the ground line and the feet point in every frame.
- `sheets.json`: the list of sheets the game should use. It starts empty.

## The files

Townsfolk:

| File | Who |
| --- | --- |
| `elra` | Captain Elra Voss |
| `odo` | Farmer Odo |
| `wren` | Herbalist Wren |
| `dalla` | Dalla |
| `tamsin` | Brother Tamsin |
| `pell` | Scout Pell |
| `grell` | Old Grell |
| `brenna` | Brenna Thistle |
| `rosa` | Rosa Kettleby, the innkeeper |
| `tobin` | Tobin the Bard |
| `pim` | Old Pim |
| `hollis` | Hollis Brand |
| `borrik` | Thane Borrik Coalbeard |
| `ashvale` | Keeper Seren Ashvale |
| `lirien` | Lirien Thornsong |
| `grukka` | Grukka Ashtusk |
| `villager1` | Townsfolk (also the shop customers) |
| `villager2` | Townsfolk (also the worshippers) |
| `patron1` | Inn patron |
| `patron2` | Traveler |
| `guard` | Brightwater Guard |

Enemies:

| File | Who |
| --- | --- |
| `goblin` | Sootcap Raider |
| `hexer` | Sootcap Hexer |
| `chief` | Chief Mukkle |
| `skulker` | Grave Skulker, also the Bonewarden Sentry |
| `risen` | Risen Bones |
| `ghoul` | Crypt Ghoul |
| `barrowskel` | Barrow Skulker |
| `sentinel` | Aldric's Sentinel |
| `rimeminer` | Frostbound Miner |
| `forgeguard` | The Rimebound Forgeguard |
| `vargoth` | Vargoth the Bone Warden |
| `drowned` | Drowned Thrall |
| `tidewraith` | The Tidewraith |

## The layout

- A sheet is a grid of **8 columns and 5 rows**. Each frame in the originals is **400 x 440 pixels**, so a sheet is 3200 x 2200.
- **Row 1, idle:** 8 frames, one slow breath, about 3 seconds for the loop.
- **Row 2, walk:** 8 frames, one full stride (both feet), a bit under a second for the loop.
- **Row 3, attack:** 4 frames from the wind-up to the end of the swing. It plays fast, in about 0.15 seconds. Columns 5 to 8 stay empty.
- **Row 4, back idle** and **row 5, back walk:** the same, seen from behind, for when they walk away from you. **These two rows are optional.** Leave them off (a 3-row sheet, 3200 x 1320) and the game uses the front rows for that too.
- **Facing you.** People are drawn from the front. The game mirrors the picture when they walk left.
- **Feet point:** pixel 200, 396 inside each frame (from the frame's top-left corner), half way across and 90% of the way down. That spot sits on the ground in the game. Keep the feet on the ground line through it.
- **Scale:** the frame is 76 game units tall, so about 5.8 pixels per unit. A grown-up is about 330 pixels tall.
- Keep the background **transparent**.
- Size: some people are drawn smaller by the game (the Sootcap goblins at 82%, Chief Mukkle and the Risen Bones at 90%), and some bigger (the Tidewraith is shown almost twice as tall). Their sheets are at full size like everyone else, and the game sizes them, so don't resize them yourself.

### Fewer frames, or another size

- The game counts the frames in each row from the left until it reaches an empty one. A 4-frame walk works: draw frames 1 to 4 and leave 5 to 8 empty.
- An empty walk row means the idle frames are used while walking. An empty attack row means no attack frames.
- **Any size works.** The game reads the frame size from the picture: the width divided by 8, and the height divided by 5 or by 3, whichever gives frames closer to the template's shape. It scales the frame so its height matches the game size and puts the feet half way across, 90% of the way down. So 3200 x 2200, 3200 x 1320 and 3061 x 1312 all work with no settings. Pick a width that divides by 8 (like 3200) so every frame lines up exactly.
- **Stored smaller in the game.** Sheets in this folder are kept at half size (1600 x 1100) with up to 256 colours, so the game stays quick to load on phones. Each one's size and feet point are in sheets.json. Keep your full-size drawings elsewhere and send those.
- **Keep each person inside their own frame.** Nothing should cross into the frame above or below, and every frame's feet should sit on the same ground line.
- If your frames have the feet somewhere else, or you want someone bigger or smaller than their frame, say so per sheet in `sheets.json`:
  - `"feet": [x, y]`: the feet point in pixels inside a frame.
  - `"ppu": 6`: pixels per game unit. Bigger means a smaller person in the game. The default is the frame height divided by 76.
  - `"frame": [w, h]`: the frame size in pixels, if the sheet has extra space at the edges.
  - `"rows": 3` or `"rows": 5`: if the game guesses the row count wrong.

## What the game adds

The game adds its own soft lighting, an outline glow on the lit side, the ground shadow and the hit flash, the same as for the code art. So draw the person evenly lit. Glowing eyes and magic in a sheet are painted as normal color, without the extra glow the code art adds.

## Using your sheets

1. Save the edited PNG in this folder (`sprites/people/`), with the same file name, for example `rosa.png`.
2. Add it to `sheets.json`:

```json
{
  "sheets": {
    "rosa": "rosa.png",
    "chief": { "file": "chief.png", "feet": [200, 400] },
    "villager2": "villager1.png"
  }
}
```

The name on the left is the person (the file names in the tables above). One picture can stand in for several people, like `villager2` above.

Or send the PNGs in the chat and I'll put them in and update the site.

## Re-exporting the originals

`tools/export-sheets.mjs` draws the code art into these sheets again:

```
npm i @napi-rs/canvas
node tools/export-sheets.mjs people
node tools/export-sheets.mjs people my-folder 382 437
```

The two numbers are the frame width and height (400 x 440 by default).
