import {chromium} from '@playwright/test';
import {mkdir, readdir, readFile} from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const output = path.join(root, 'artifacts/tile-readability-final');
const themes = [
  ['food-dessert', 'Food Dessert'],
  ['japanese-food', 'Japanese Food'],
  ['coffee-shop', 'Coffee Shop'],
  ['forest', 'Forest'],
  ['ocean', 'Ocean'],
  ['cozy-home', 'Cozy Home'],
  ['space', 'Space'],
  ['art-studio', 'Art Studio'],
];

const tileGroups = await Promise.all(themes.map(async ([id, label]) => {
  const themePath = path.join(root, 'public/assets/tiles', id);
  const names = (await readdir(themePath, {withFileTypes: true}))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
  const tiles = await Promise.all(names.map(async (name) => {
    const directory = path.join(themePath, name);
    const png = (await readdir(directory)).filter((file) => file.endsWith('.png')).sort()[0];
    if (!png) throw new Error(`No production PNG found for ${id}/${name}`);
    const bytes = await readFile(path.join(directory, png));
    return {name, source: `data:image/png;base64,${bytes.toString('base64')}`};
  }));
  if (tiles.length !== 24) throw new Error(`${label} has ${tiles.length} tiles; expected 24`);
  return {label, tiles};
}));

await mkdir(output, {recursive: true});
const browser = await chromium.launch({headless: true});

try {
  for (const size of [64, 72, 80]) {
    const page = await browser.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
    const sections = tileGroups.map(({label, tiles}) => `<section><h2>${label}</h2><div class="grid">${tiles.map(({name, source}) => `<figure><div class="image"><img src="${source}" alt=""></div><figcaption>${name}</figcaption></figure>`).join('')}</div></section>`).join('');
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
      *{box-sizing:border-box}body{margin:0;padding:24px;color:#111;background:#fff;font:12px Arial,sans-serif}h1{margin:0 0 22px;font-size:22px}section{margin:0 0 24px;break-inside:avoid}h2{margin:0 0 9px;padding-bottom:5px;border-bottom:1px solid #bbb;font-size:16px}.grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:8px}figure{min-width:0;margin:0;padding:5px;border:1px solid #ddd;background:#f7f7f7;text-align:center}.image{display:grid;height:${size}px;place-items:center}.image img{display:block;width:${size}px;height:${size}px;object-fit:contain}figcaption{margin-top:4px;overflow-wrap:anywhere;font-size:10px;line-height:1.15}
    </style></head><body><h1>Open-Link Production Tiles — ${size}px</h1>${sections}</body></html>`, {waitUntil: 'load'});
    await page.screenshot({path: path.join(output, `tile-review-board-${size}.png`), fullPage: true});
    await page.close();
  }
} finally {
  await browser.close();
}
