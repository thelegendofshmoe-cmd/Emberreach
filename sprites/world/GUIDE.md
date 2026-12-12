# World (226 pictures)

Everything here is drawn in the isometric ink look at 3 pixels per screen pixel. Each picture's size is exactly the box the game fills, so keep the size and keep the base of the object where it sits now.

- **buildings/** (68): every building, tent and the fountain, one picture for each of the four camera views. Names read `<map>_<type>_<x>_<y>_r<view>.png`, for example `world_chapel_55_75_r0.png` is the chapel at 55,75 seen from view 0. Turning the camera one step to the right moves to r1, then r2, r3.
- **nature/** (25): trees, pines, dead trees, bushes, stumps, rocks, standing stones and crystals. The number is the variant.
- **furniture/** (44): beds, tables, shelves, kegs, crates, lamps, the altar, pews and the rest. Some come in four numbers because they face four ways.
- **walls/** (89): fences (fenceX, fenceY), outdoor walls (wall0 to wall3) and indoor room walls. `iw...` files are the tall back walls of a room for each interior style, with what hangs on them (window, picture, shelf, sconce, banner, arch); `x` and `y` say which way the wall faces; `is...` files are the low cut stubs at the front of a room.

Night window glow and cast shadows stay in code, so paint windows lit by day and leave shadows off.

## In the game

The game reads every picture listed in `art.json` in this folder (key = file name without .png). Buildings are kept at half size here to keep the game light on phones.
