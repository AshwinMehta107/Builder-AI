import { createHash } from 'node:crypto';
import { posix } from 'node:path';

// Photo IDs from the generator's Unsplash catalog.
const themes = [
  [/restaurant|cafe|food|bakery|pizza|dining|coffee|kitchen/i, 'Saffron Table', '#a83e21', 'M12 29h40a20 18 0 0 1-40 0M24 22q-6-5 0-10m9 10q-6-5 0-10m9 10q-6-5 0-10', ['1476224203421-9ac39bcb3327','1565299624946-b28f40a0ae38']],
  [/travel|tourism|hotel|resort|outdoor|nature|adventure/i, 'Roam', '#08645d', 'M8 46l18-30 11 18 6-10 13 22zM20 26l6 4 5-5', ['1507525428034-b723cf961d3e','1470071459604-3b5ec3a7fe05']],
  [/shop|store|e-?commerce|fashion|retail/i, 'Forma', '#65356a', 'M15 23h34l3 29H12zM24 27V17a8 8 0 0 1 16 0v10', ['1491553895911-0055eca6402d','1523275335684-37898b6baf30']],
  [/developer|software|coding|programmer|tech|saas/i, 'Pixel Works', '#2643ad', 'M21 20L9 32l12 12m22-24 12 12-12 12M37 14L27 50', ['1498050108023-c5249f4df085','1555066931-4365d14bab8c','1486312338219-ce68d2c6f44d']],
  [/agency|business|consulting|finance|office/i, 'Northline', '#214936', 'M13 49V32m18 17V22m18 27V12M12 21L32 10', ['1486406146926-c627a92ad1ab','1454165804606-c3d57bc86b40','1460925895917-afdab827c52f']],
  [/.*/, 'Studio Nova', '#33316d', '', ['1618005182384-a83a8bd57fbe','1557683316-973673baf926','1519608487953-e999c86e7455']],
];

const svg = (box, body) => 'data:image/svg+xml;base64,' +
  Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+box+'">'+body+'</svg>').toString('base64');

export function siteVisuals(prompt) {
  const [,brand,color,path,photos] = themes.find(([pattern]) => pattern.test(prompt));
  const title = prompt.match(/(?:named|called|brand name)\s+["“']?([\p{L}\d&-]+(?: +(?!(?:with|for|and|website|using)\b)[\p{L}\d&-]+){0,2})/iu)?.[1] || brand;
  const [seed, offset] = createHash('sha256').update(prompt).digest();
  const symbol = path ? '<path d="'+path+'" stroke="white" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"/>' :
    '<text x="32" y="44" text-anchor="middle" font-family="serif" font-size="36" fill="white">'+title[0].toUpperCase()+'</text>';
  const logo = svg('64 64', '<rect width="64" height="64" rx="'+(12+seed%21)+'" fill="'+color+'"/>'+symbol);
  const art = svg('800 500', '<rect width="800" height="500" fill="'+color+'"/><circle cx="550" cy="140" r="105" fill="#ffd493"/><path fill="#fff" opacity=".24" d="M0 210Q300 560 800 190V500H0Z"/><path fill="#101828" opacity=".45" d="M0 420Q340 100 800 460V500H0Z"/>');
  const images = photos.map((_,i) => 'https://images.unsplash.com/photo-'+photos[(i+offset)%photos.length]+'?auto=format&fit=crop&w=1200&q=82');
  return {title, logo, art, images};
}

export function installVisuals(files, prompt) {
  const visual = siteVisuals(prompt);
  const sources = Object.keys(files).filter(path => /\.jsx?$/.test(path));
  const includes = pattern => sources.some(path => pattern.test(files[path]));
  // Fill omitted visuals in ordinary site layouts without changing standalone tools.
  if (!includes(/<SiteVisual\s+logo\b|<img\b[^>]*logo/i)) {
    const opening = /<(?:header|nav)(?:\s+[\w-]+=(?:'[^']*'|"[^"]*"))*\s*>/;
    const header = sources.find(path => opening.test(files[path]));
    if (header) files[header] = files[header].replace(opening, '$&<SiteVisual logo />');
  }
  if (!includes(/<SiteVisual\b[^>]*\bindex=|<img\b|<svg\b/)) {
    const hero = sources.find(path => /<h1\b/.test(files[path]));
    if (hero && includes(/<header\b|<nav\b/)) files[hero] = files[hero].replace('</h1>', '</h1><SiteVisual index={0} />');
  }
  if (!includes(/<SiteVisual\b/)) return;
  for (const path of sources) {
    if (!/<SiteVisual\b/.test(files[path])) continue;
    const relative = posix.relative(posix.dirname(path), '/SiteVisual.js');
    const specifier = relative.startsWith('.') ? relative : './'+relative;
    if (!/import\s+SiteVisual\b/.test(files[path])) {
      files[path] = "import SiteVisual from '"+specifier+"';\n"+files[path];
    }
  }
  files['/SiteVisual.js'] = [
    "import React from 'react';",
    "const {logo: mark, images, art} = "+JSON.stringify(visual)+";",
    "export default function SiteVisual({logo=false, index=0, alt='', style, ...props}) {",
    "  const src = logo ? mark : images[Number(index) % images.length] || art;",
    "  const size = logo ? {width:42,height:42,verticalAlign:'middle',flexShrink:0} : {width:'100%',aspectRatio:'16/9',objectFit:'cover',display:'block'};",
    "  return <img {...props} alt={alt} style={{...size,...style}} src={src} onError={({currentTarget: img}) => { if (img.src !== art) img.src = art; }} />;",
    "}",
  ].join('\n');
}
