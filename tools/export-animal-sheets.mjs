// Export every animal's code-drawn art to editable PNG sprite sheets (see sprites/animals/GUIDE.md).
// Usage: npm i @napi-rs/canvas && node tools/export-animal-sheets.mjs [outDir] [pixelsPerUnit]
import { writeFileSync, mkdirSync } from 'node:fs';
import { loadGame, createCanvas } from './game-in-node.mjs';

const out = process.argv[2] || 'sprites/animals/originals', PPU = +(process.argv[3] || 4);
mkdirSync(out, { recursive: true });
const E = loadGame(new URL('../index.html', import.meta.url).pathname);
const { SPRITES, SHEET, drawFig, TAU, PET_ACCS, PET_ACC_COLS } = E;
const FW = SHEET.uw * PPU, FH = SHEET.uh * PPU, LW = .8;
const keys = Object.keys(SPRITES).filter(k => { const f = SPRITES[k] && SPRITES[k].fig; return f && f.type === 'beast' && f.sk === k; });
const ATK = 4; // attack frames

// the clock values that put each frame at its place in the loop (see sheetPhase in index.html)
function frameOpts(F, row, i) {
  const sd = F.seed || 0;
  if (row === 1) return { t: (i / SHEET.cols * TAU - sd) / 12, mv: true };
  if (row === 2) return { t: -sd / 2.2, atk: 1 - i / ATK };
  return { t: (i / SHEET.cols * TAU - sd) / 2.2 };
}
function drawFrame(x, F, row, i, ox, oy) {
  x.save(); x.translate(ox - SHEET.ux0 * PPU, oy - SHEET.uy0 * PPU); x.scale(PPU, PPU);
  x.beginPath(); x.rect(SHEET.ux0, SHEET.uy0, SHEET.uw, SHEET.uh); x.clip();
  drawFig(x, F, { detail: 1, lw: LW, ...frameOpts(F, row, i) }); x.restore();
}
const plain = (F) => ({ ...F, acc: 0 });
for (const k of keys) {
  const F = plain(SPRITES[k].fig), cv = createCanvas(FW * SHEET.cols, FH * SHEET.rows), x = cv.getContext('2d');
  for (let row = 0; row < SHEET.rows; row++) for (let i = 0; i < (row === 2 ? ATK : SHEET.cols); i++) drawFrame(x, F, row, i, i * FW, row * FH);
  writeFileSync(`${out}/${k}.png`, cv.toBuffer('image/png'));
}

// a layout template: the grid, the feet point, the ground line, labels
{
  const cv = createCanvas(FW * SHEET.cols, FH * SHEET.rows), x = cv.getContext('2d'), names = ['idle', 'walk', 'attack'];
  for (let r = 0; r < SHEET.rows; r++) for (let i = 0; i < SHEET.cols; i++) {
    const X = i * FW, Y = r * FH, used = r < 2 || i < ATK, fx = X - SHEET.ux0 * PPU, fy = Y - SHEET.uy0 * PPU;
    x.fillStyle = used ? (((r + i) % 2) ? '#f3ecdf' : '#e8dfcf') : '#b9b4ab'; x.fillRect(X, Y, FW, FH);
    x.strokeStyle = '#7a6a58'; x.lineWidth = 2; x.strokeRect(X + 1, Y + 1, FW - 2, FH - 2);
    if (used) {
      x.strokeStyle = 'rgba(60,120,200,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X, fy + .5); x.lineTo(X + FW, fy + .5); x.stroke();
      x.strokeStyle = '#d0302a'; x.lineWidth = 2; x.beginPath(); x.moveTo(fx - 8, fy); x.lineTo(fx + 8, fy); x.moveTo(fx, fy - 8); x.lineTo(fx, fy + 8); x.stroke();
      x.fillStyle = 'rgba(60,120,200,.9)'; x.font = '13px sans-serif'; x.fillText('ground', X + 6, fy - 4);
      x.fillStyle = '#d0302a'; x.fillText(`feet ${fx},${fy}`, fx + 10, fy + 16);
      x.fillStyle = 'rgba(42,32,48,.45)'; x.fillText('faces right →', X + FW - 96, Y + 22);
    }
    x.fillStyle = '#2a2030'; x.font = 'bold 16px sans-serif'; x.fillText(used ? `${names[r]} ${i + 1}` : 'unused', X + 8, Y + 22);
    x.font = '12px sans-serif'; x.fillStyle = '#5a4a3a'; x.fillText(`pixels x ${X}-${X + FW - 1}, y ${Y}-${Y + FH - 1}`, X + 8, Y + 40);
  }
  writeFileSync(`${out}/_template.png`, cv.toBuffer('image/png'));
}

// where pet gear sits, for each body shape: neck (N) and head (H) markers on idle frame 1, then each item
{
  const shapes = ['wolf', 'boar', 'lynx', 'spider', 'lurker'], C = PET_ACCS.length;
  const cv = createCanvas(FW * C, FH * shapes.length), x = cv.getContext('2d');
  x.fillStyle = '#f3ecdf'; x.fillRect(0, 0, cv.width, cv.height);
  shapes.forEach((sh, r) => {
    const F0 = SPRITES[sh].fig, A = E.BEAST_ANCH[sh];
    for (let a = 0; a < C; a++) {
      const F = { ...F0, acc: a, accCol: PET_ACC_COLS[1] };
      drawFrame(x, F, 0, 0, a * FW, r * FH);
      x.fillStyle = '#2a2030'; x.font = 'bold 14px sans-serif'; x.fillText(a ? PET_ACCS[a] : sh + ' anchors', a * FW + 8, r * FH + 20);
      if (!a) {
        const bob = Math.sin(0) * .3; // idle frame 1
        for (const [px, py, lab, col] of [[A.nx, A.ny - bob, 'N neck', '#2b5aa8'], [A.hx, A.hy - bob, 'H head', '#d0302a']]) {
          const X = a * FW + (px - SHEET.ux0) * PPU, Y = r * FH + (py - SHEET.uy0) * PPU;
          x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.arc(X, Y, 6, 0, Math.PI * 2); x.moveTo(X - 10, Y); x.lineTo(X + 10, Y); x.moveTo(X, Y - 10); x.lineTo(X, Y + 10); x.stroke();
          x.fillStyle = col; x.font = '12px sans-serif'; x.fillText(`${lab} ${Math.round((px - SHEET.ux0) * PPU)},${Math.round((py - SHEET.uy0) * PPU)}`, X + 9, Y - 8);
        }
      }
      x.strokeStyle = '#7a6a58'; x.lineWidth = 1; x.strokeRect(a * FW + .5, r * FH + .5, FW - 1, FH - 1);
    }
  });
  writeFileSync(`${out}/_pet-gear.png`, cv.toBuffer('image/png'));
}

// one picture of every animal and its file name
{
  const per = 6, rows = Math.ceil(keys.length / per), cv = createCanvas(FW * per, (FH + 24) * rows), x = cv.getContext('2d');
  x.fillStyle = '#f3ecdf'; x.fillRect(0, 0, cv.width, cv.height);
  keys.forEach((k, j) => { const X = (j % per) * FW, Y = Math.floor(j / per) * (FH + 24); drawFrame(x, plain(SPRITES[k].fig), 0, 0, X, Y); x.fillStyle = '#2a2030'; x.font = 'bold 15px sans-serif'; x.fillText(k + '.png', X + 8, Y + FH + 16); });
  writeFileSync(`${out}/_all-animals.png`, cv.toBuffer('image/png'));
}
console.log(JSON.stringify({ out, ppu: PPU, frame: [FW, FH], sheets: keys }));
