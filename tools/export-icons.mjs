// Export every code-drawn ability and item icon at 256x256 for redrawing, plus two templates.
// Usage: node tools/export-icons.mjs <out-dir>
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadGame, createCanvas } from './game-in-node.mjs';
const out = process.argv[2] || 'icon-export'; mkdirSync(out, { recursive: true });
const E = loadGame(new URL('../index.html', import.meta.url).pathname), S = 256;
const save = (c, name) => writeFileSync(`${out}/${name}`, c.toBuffer('image/png'));
const abil = {};
for (const id in E.ABIL) { const a = E.ABIL[id]; if (a.icon && !abil[a.icon]) abil[a.icon] = [a.name, a.col]; }
Object.assign(abil, { attack: ['Attack', '#8a5a2a'], potion: ['Healing Potion', '#5a2a2a'], home: ['Waystone', '#2a4a7a'] });
const list = [];
for (const k in abil) {
  const c = createCanvas(S, S), x = c.getContext('2d'); x.scale(S / 64, S / 64); E.drawAbilityIcon(x, 64, k, abil[k][1]);
  save(c, `ab_${k}.png`); list.push(`ab_${k}.png  ${abil[k][0]}`);
}
for (const k in E.ITEM_ROWS) {
  const small = createCanvas(14, 14); E.drawItemIcon(small.getContext('2d'), k, 1);
  const c = createCanvas(S, S), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(small, 2, 2, 252, 252);
  save(c, `it_${k}.png`); list.push(`it_${k}.png  ${k === 'junk' ? 'junk loot' : k} items`);
}
// templates: transparent, with faint guide lines
function template(circle) {
  const c = createCanvas(S, S), x = c.getContext('2d');
  x.strokeStyle = 'rgba(255,0,200,.55)'; x.lineWidth = 2; x.setLineDash([8, 6]);
  if (circle) { x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(S / 2, S / 2, S * .4, 0, Math.PI * 2); x.stroke(); }
  else { x.strokeRect(1, 1, S - 2, S - 2); x.strokeRect(S * .08, S * .08, S * .84, S * .84); }
  return c;
}
save(template(true), '_template-ability-256.png'); save(template(false), '_template-item-256.png');
writeFileSync(`${out}/icon-list.txt`, list.join('\n') + '\n');
console.log(list.length, 'icons');
