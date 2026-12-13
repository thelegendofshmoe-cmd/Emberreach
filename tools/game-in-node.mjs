// Load the game's script in Node with a real canvas, for exporting art and testing figures.
// Needs: npm i @napi-rs/canvas
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createCanvas, loadImage, Image } from '@napi-rs/canvas';

export function loadGame(htmlPath) {
  const html = readFileSync(htmlPath, 'utf8');
  const a = html.indexOf('<script>{'), b = html.indexOf('}</script>', a);
  let src = html.slice(a + '<script>'.length, b + 1);
  // real canvases instead of the Node stub
  src = src.replace("if (IS_NODE) return { width: w, height: h, getContext: () => STUBCTX, toDataURL: () => '' };", 'if (IS_NODE) return __mk(w, h);');
  const names = ['SPRITES', 'initSprites', 'drawFig', 'BEAST_ANCH', 'PET_ACCS', 'PET_ACC_COLS', 'MOB_PAL', 'RARE_PAL', 'MOB_VAR_NAMES', 'MOBS', 'TAU', 'figCanvas', 'drawPortrait',
    'SHEET_KINDS', 'SHEET_COLS', 'SHEETS', 'beastAnch', 'sheetMeasure', 'sheetPhase', 'drawSheetFrame', 'sheetBob', 'NPC_FIGS', 'genWorld', 'worldRegion', 'ABIL', 'ITEM_ROWS', 'drawAbilityIcon', 'drawItemIcon', 'abilityIcon', 'itemIcon', 'ICON_ART', 'ICON_CACHE', 'ART', 'heroFig', 'LOOK_DEFAULT', 'RACES', 'figHeadY', 'HEAD_Y_STD'];
  src = src.slice(0, -1) + '\nglobalThis.__E = {' + names.map(n => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`).join(', ') + '};\n}';
  globalThis.__mk = (w, h) => createCanvas(Math.max(1, w | 0), Math.max(1, h | 0));
  vm.runInThisContext(src, { filename: htmlPath });
  const E = globalThis.__E; E.initSprites();
  return E;
}
export { createCanvas, loadImage, Image };
