import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const themeDir = path.join(root, 'theme');
const startMarker = '<!-- seno-theme-start -->';
const endMarker = '<!-- seno-theme-end -->';

if (!fs.existsSync(dist)) {
  console.error('inject-theme: dist/ does not exist; run the static build first.');
  process.exit(1);
}

fs.mkdirSync(path.join(dist, 'theme'), { recursive: true });
for (const file of ['site.css', 'theme.js']) {
  const source = path.join(themeDir, file);
  if (!fs.existsSync(source)) {
    console.error(`inject-theme: missing theme/${file}`);
    process.exit(1);
  }
  fs.copyFileSync(source, path.join(dist, 'theme', file));
}

const cssHash = crypto.createHash('sha1').update(fs.readFileSync(path.join(themeDir, 'site.css'))).digest('hex').slice(0, 10);
const jsHash = crypto.createHash('sha1').update(fs.readFileSync(path.join(themeDir, 'theme.js'))).digest('hex').slice(0, 10);

const themeBlock = `${startMarker}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&amp;family=Manrope:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" id="seno-theme-css" href="/theme/site.css?v=${cssHash}">
<script src="/theme/theme.js?v=${jsHash}" defer></script>
${endMarker}`;

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

let injected = 0;
for (const file of walk(dist)) {
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(new RegExp(`${startMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${endMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g'), '');
  if (!html.includes(endMarker)) {
    if (/<\/head>/i.test(html)) html = html.replace(/<\/head>/i, `${themeBlock}\n</head>`);
    else html = `${themeBlock}\n${html}`;
  }
  const is404 = path.basename(file) === '404.html' && path.dirname(file) === dist;
  html = html.replace(/<body\b([^>]*)>/i, (full, attrs) => {
    const extra = `${is404 ? ' page-404' : ''} seno-theme`.trim();
    if (/\bclass=["']/i.test(attrs)) {
      attrs = attrs.replace(/\bclass=["']([^"']*)["']/i, (m, classes) => {
        const cleaned = classes.split(/\s+/).filter((c) => c && c !== 'seno-theme' && c !== 'page-404').join(' ');
        return `class="${`${cleaned} ${extra}`.trim()}"`;
      });
    } else {
      attrs += ` class="${extra}"`;
    }
    return `<body${attrs}>`;
  });
  fs.writeFileSync(file, html);
  injected += 1;
}

console.log(`Theme injected into ${injected} HTML pages; CSS ${cssHash}, JS ${jsHash}.`);
