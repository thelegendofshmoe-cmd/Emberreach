# Ground (15 squares)

One square per ground type: grass, dirt, cobble, water, mud, grave, rocky, floor, wall, bridge, farm, forest, swampw (swamp water), void, plank.

**Size:** 256 by 256 pixels, covering 4 by 4 tiles (64 pixels a tile), seen from straight above. The game lays it flat and turns it to the isometric angle itself, so don't draw it in perspective.

**It must tile:** the left edge has to continue into the right edge and the top into the bottom. These versions already tile, so keep that when you repaint.

Flowers, mushrooms, reeds, rugs and soft shadows stay as code on top.

## In the game

The game reads every picture listed in `art.json` in this folder. Anything left out keeps the art drawn in code.
