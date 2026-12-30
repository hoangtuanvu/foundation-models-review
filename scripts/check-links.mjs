// Fails when a page in the built site links to a file or anchor inside the site that does not exist.
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const DIR = process.argv[2] || 'site';
const pages = readdirSync(DIR).filter(f => f.endsWith('.html'));
const html = Object.fromEntries(pages.map(p => [p, readFileSync(DIR + '/' + p, 'utf8')]));
const ids = Object.fromEntries(pages.map(p => [p, new Set([...html[p].matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))]));
let links = 0;
const broken = [];
for (const p of pages) for (const [, u] of html[p].matchAll(/\s(?:href|src)="([^"]+)"/g)) {
  if (/^(https?:|mailto:|data:)/.test(u)) continue;
  links++;
  const [pathq, frag] = u.split('#'), path = pathq.split('?')[0], target = path || p;
  if (path && !existsSync(DIR + '/' + path)) broken.push(p + ' -> ' + u);
  else if (frag && ids[target] && !ids[target].has(decodeURIComponent(frag))) broken.push(p + ' -> ' + u);
}
if (broken.length) {
  console.error(broken.length + ' broken links:\n' + broken.join('\n'));
  process.exit(1);
}
console.log(links + ' links inside the site, none broken');
