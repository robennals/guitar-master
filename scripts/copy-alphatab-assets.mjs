// Copies alphaTab's music font and soundfont into public/ so the browser can load them.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const src = path.resolve('node_modules/@coderline/alphatab/dist');
const dest = path.resolve('public/alphatab');
if (!existsSync(src)) process.exit(0);
mkdirSync(dest, { recursive: true });
for (const dir of ['font', 'soundfont']) {
  if (existsSync(path.join(src, dir))) cpSync(path.join(src, dir), path.join(dest, dir), { recursive: true });
}
