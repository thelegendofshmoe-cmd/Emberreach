// Export the code-drawn art to editable PNG sprite sheets (see GUIDE.md in sprites/animals and sprites/people).
// Usage: npm i @napi-rs/canvas
//        node tools/export-sheets.mjs animals [outDir] [frameWidth frameHeight]
//        node tools/export-sheets.mjs people  [outDir] [frameWidth frameHeight]
import { writeFileSync, mkdirSync } from 'node:fs';
import { loadGame, createCanvas } from './game-in-node.mjs';

const set = process.argv[2] === 'people' ? 'people' : 'animals', kind = set === 'people' ? 'hum' : 'beast';
const out = process.argv[3] || `sprites/${set}/originals`;
const E = loadGame(new URL('../index.html', import.meta.url).pathname);
const { SPRITES, SHEET_KINDS, SHEET_COLS, drawFig, TAU, PET_ACCS, PET_ACC_COLS } = E, K = SHEET_KINDS[kind];
const FW = +(process.argv[4] || (kind === 'hum' ? 400 : 240)), FH = +(process.argv[5] || (kind === 'hum' ? 440 : 200));
const PPU = FH / K.uh, FX = FW * K.feet[0], FY = FH * K.feet[1], ROWS = K.rows[0], ATK = 4, COLS = SHEET_COLS;
const ROWN = kind === 'hum' ? ['idle', 'walk', 'attack', 'back idle', 'back walk'] : ['idle', 'walk', 'attack'];
mkdirSync(out, { recursive: true });
const keys = Object.keys(SPRITES).filter(k => { const f = SPRITES[k] && SPRITES[k].fig; return f && f.type === kind && f.sk === k; });

// the clock values that put each frame at its place in its loop (see sheetPhase in index.html)
function frameOpts(F, row, i) {
  const sd = F.seed || 0, u = i / COLS * TAU;
  if (kind === 'hum') {
    if (row === 1 || row === 4) return { t: 0, mv: true, wa: u, ph: Math.sin(u), bob: Math.abs(Math.sin(u)) * 1.2, back: row === 4 };
    if (row === 2) return { t: -sd / 2.1, atk: 1 - i / ATK };
    return { t: (u - sd) / 2.1, back: row === 3 };
  }
  if (row === 1) return { t: (u - sd) / 12, mv: true };
  if (row === 2) return { t: -sd / 2.2, atk: 1 - i / ATK };
  return { t: (u - sd) / 2.2 };
}
// the figure as the sheet holds it: no size scaling (the game applies it) and no pet gear (drawn on top)
const plain = (F) => kind === 'beast' ? { ...F, acc: 0, sc: undefined } : { ...F, sc: undefined };
function drawFrame(x, F, row, i, ox, oy) {
  x.save(); x.beginPath(); x.rect(ox, oy, FW, FH); x.clip(); x.translate(ox + FX, oy + FY); x.scale(PPU, PPU);
  drawFig(x, F, { detail: 1, lw: .8, ...frameOpts(F, row, i) }); x.restore();
}
const used = (r, i) => r !== 2 || i < ATK;
for (const k of keys) {
  const F = plain(SPRITES[k].fig), cv = createCanvas(FW * COLS, FH * ROWS), x = cv.getContext('2d');
  for (let row = 0; row < ROWS; row++) for (let i = 0; i < COLS; i++) if (used(row, i)) drawFrame(x, F, row, i, i * FW, row * FH);
  writeFileSync(`${out}/${k}.png`, cv.toBuffer('image/png'));
}

// a layout template: the grid, the feet point, the ground line, labels
{
  const cv = createCanvas(FW * COLS, FH * ROWS), x = cv.getContext('2d'), fs = Math.max(12, Math.round(FW / 18));
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < COLS; i++) {
    const X = i * FW, Y = r * FH, u = used(r, i), fx = X + FX, fy = Y + FY;
    x.fillStyle = u ? (r >= 3 ? (((r + i) % 2) ? '#e4ecf3' : '#d6e0ea') : (((r + i) % 2) ? '#f3ecdf' : '#e8dfcf')) : '#b9b4ab'; x.fillRect(X, Y, FW, FH);
    x.strokeStyle = '#7a6a58'; x.lineWidth = 2; x.strokeRect(X + 1, Y + 1, FW - 2, FH - 2);
    if (u) {
      x.strokeStyle = 'rgba(60,120,200,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X, fy + .5); x.lineTo(X + FW, fy + .5); x.stroke();
      x.strokeStyle = '#d0302a'; x.lineWidth = 2; x.beginPath(); x.moveTo(fx - 10, fy); x.lineTo(fx + 10, fy); x.moveTo(fx, fy - 10); x.lineTo(fx, fy + 10); x.stroke();
      x.font = `${fs - 2}px sans-serif`; x.fillStyle = 'rgba(60,120,200,.9)'; x.fillText('ground', X + 6, fy - 5);
      x.fillStyle = '#d0302a'; x.fillText(`feet ${Math.round(fx - X)},${Math.round(fy - Y)}`, fx + 12, fy + fs);
      x.fillStyle = 'rgba(42,32,48,.5)'; x.fillText(kind === 'hum' ? (r >= 3 ? 'from behind (optional row)' : 'facing you') : 'faces right →', X + FW * .45, Y + fs + 6);
    }
    x.fillStyle = '#2a2030'; x.font = `bold ${fs}px sans-serif`; x.fillText(u ? `${ROWN[r]} ${i + 1}` : 'unused', X + 8, Y + fs + 6);
    x.font = `${fs - 3}px sans-serif`; x.fillStyle = '#5a4a3a'; x.fillText(`pixels x ${X}-${X + FW - 1}, y ${Y}-${Y + FH - 1}`, X + 8, Y + fs * 2 + 10);
  }
  writeFileSync(`${out}/_template.png`, cv.toBuffer('image/png'));
}

// one picture of everything in the set with its file name
{
  const per = kind === 'hum' ? 8 : 6, LH = 28, rows = Math.ceil(keys.length / per), cv = createCanvas(FW * per, (FH + LH) * rows), x = cv.getContext('2d');
  x.fillStyle = '#f3ecdf'; x.fillRect(0, 0, cv.width, cv.height);
  keys.forEach((k, j) => { const X = (j % per) * FW, Y = Math.floor(j / per) * (FH + LH); drawFrame(x, plain(SPRITES[k].fig), 0, 0, X, Y); x.fillStyle = '#2a2030'; x.font = 'bold 18px sans-serif'; x.fillText(k + '.png', X + 8, Y + FH + 20); });
  writeFileSync(`${out}/_all-${set}.png`, cv.toBuffer('image/png'));
}

// animals: where pet gear sits on each body shape, neck (N) and head (H) on idle frame 1, then each item
if (kind === 'beast') {
  const shapes = ['wolf', 'boar', 'lynx', 'spider', 'lurker'], C = PET_ACCS.length;
  const cv = createCanvas(FW * C, FH * shapes.length), x = cv.getContext('2d');
  x.fillStyle = '#f3ecdf'; x.fillRect(0, 0, cv.width, cv.height);
  shapes.forEach((sh, r) => {
    const F0 = SPRITES[sh].fig, A = E.BEAST_ANCH[sh];
    for (let a = 0; a < C; a++) {
      drawFrame(x, { ...F0, acc: a, accCol: PET_ACC_COLS[1], sc: undefined }, 0, 0, a * FW, r * FH);
      x.fillStyle = '#2a2030'; x.font = 'bold 14px sans-serif'; x.fillText(a ? PET_ACCS[a] : sh + ' anchors', a * FW + 8, r * FH + 20);
      if (!a) for (const [px, py, lab, col] of [[A.nx, A.ny, 'N neck', '#2b5aa8'], [A.hx, A.hy, 'H head', '#d0302a']]) {
        const X = a * FW + FX + px * PPU, Y = r * FH + FY + py * PPU;
        x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.arc(X, Y, 6, 0, Math.PI * 2); x.moveTo(X - 10, Y); x.lineTo(X + 10, Y); x.moveTo(X, Y - 10); x.lineTo(X, Y + 10); x.stroke();
        x.fillStyle = col; x.font = '12px sans-serif'; x.fillText(`${lab} ${Math.round(FX + px * PPU)},${Math.round(FY + py * PPU)}`, X + 9, Y - 8);
      }
      x.strokeStyle = '#7a6a58'; x.lineWidth = 1; x.strokeRect(a * FW + .5, r * FH + .5, FW - 1, FH - 1);
    }
  });
  writeFileSync(`${out}/_pet-gear.png`, cv.toBuffer('image/png'));
}
console.log(JSON.stringify({ set, out, frame: [FW, FH], feet: [FX, FY], ppu: +PPU.toFixed(4), rows: ROWS, sheets: keys }));
