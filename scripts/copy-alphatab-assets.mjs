// Copies alphaTab's music font into public/ so the browser can load them.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const src = path.resolve('node_modules/@coderline/alphatab/dist');
const dest = path.resolve('public/alphatab');
if (!existsSync(src)) process.exit(0);
mkdirSync(dest, { recursive: true });
if (existsSync(path.join(src, 'font'))) cpSync(path.join(src, 'font'), path.join(dest, 'font'), { recursive: true });
