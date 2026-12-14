#!/usr/bin/env node
/**
 * Build-layer remediation for the static birdstesting.com mirror.
 *
 * The source is a WordPress/TranslatePress export. This script deliberately
 * operates on dist/ after the raw mirror has been copied, so src/html stays
 * untouched and the source snapshot remains recoverable.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/data/pages.json'), 'utf8'));
const canonicalOrg = 'Zhangjiakou SENO Biotechnology Co., Ltd';
const siteOrigin = 'https://birdstesting.com';
const sitemapLastmod = '2026-12-14';

const langNames = {
  en: 'en-US',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  zh: 'zh-TW',
  es: 'es-ES',
  ko: 'ko-KR',
  ja: 'ja',
  pt: 'pt-BR',
  ru: 'ru-RU',
};
const fullCodes = new Set([...Object.values(langNames), 'x-default']);
const shortCodes = new Set(Object.keys(langNames));

const pageByKey = new Map();
for (const page of manifest) {
  pageByKey.set(unquotePath(page.path), { ...page, key: unquotePath(page.path) });
}
const routeKeys = new Set(pageByKey.keys());
const urlByKey = new Map(manifest.map((page) => [unquotePath(page.path), page.url]));

function unquotePath(value) {
  try {
    return decodeURIComponent(value).replace(/\/$/, '') || '/';
  } catch {
    return value.replace(/\/$/, '') || '/';
  }
}

function langOfKey(key) {
  const first = key.split('/').filter(Boolean)[0];
  return Object.prototype.hasOwnProperty.call(langNames, first) ? langNames[first] : 'en-US';
}

function langPrefix(key) {
  const first = key.split('/').filter(Boolean)[0];
  return Object.prototype.hasOwnProperty.call(langNames, first) ? first : 'en';
}

function pagePath(key) {
  if (key === '/') return '/';
  return `${key}/`;
}

function encodedPath(key) {
  const source = urlByKey.get(key);
  if (source) {
    try {
      return new URL(source).pathname || pagePath(key);
    } catch {
      // fall through
    }
  }
  return encodeURI(pagePath(key));
}

function absoluteUrl(key) {
  const source = urlByKey.get(key);
  return source || `${siteOrigin}${pagePath(key)}`;
}

function decodeHtml(value) {
  return value
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Number.parseInt(n, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&hellip;/g, '…')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–');
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function stripTags(value) {
  return decodeHtml(
    value
      .replace(/<(script|style|noscript|svg|iframe|form)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function getMain(html) {
  const start = html.search(/<main\b[^>]*>/i);
  if (start < 0) return '';
  const open = html.match(/<main\b[^>]*>/i);
  if (!open) return '';
  const end = html.toLowerCase().lastIndexOf('</main>');
  if (end <= start) return '';
  return html
    .slice(start + open[0].length, end)
    .replace(/<nav\b[^>]*class=["'][^"']*(?:breadcrumb|rank-math-breadcrumb)[^"']*["'][\s\S]*?<\/nav>/gi, ' ')
    .replace(/<div\b[^>]*class=["'][^"']*(?:breadcrumb|rank-math-breadcrumb)[^"']*["'][\s\S]*?<\/div>/gi, ' ');
}

function textMetrics(text) {
  const cjk = (text.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const words = (text.match(/\p{L}+/gu) || []).length;
  return { cjk, words, chars: text.length };
}

function bodyType(html) {
  const body = html.match(/<body\b[^>]*class=["']([^"']*)["']/i);
  const classes = new Set((body?.[1] || '').split(/\s+/));
  if (classes.has('woocommerce-cart') || classes.has('woocommerce-checkout')) return 'commerce';
  if (classes.has('woocommerce-account')) return 'account';
  if (classes.has('single-product')) return 'product';
  if (classes.has('single-post')) return 'post';
  if (classes.has('home')) return 'home';
  if (['archive', 'post-type-archive', 'tax-product_cat', 'blog', 'paged'].some((c) => classes.has(c))) return 'archive';
  if (classes.has('page')) return 'page';
  return 'other';
}

function metaRegex(name) {
  return new RegExp(`<meta\\b[^>]*\\bname=["']${name}["'][^>]*>`, 'i');
}

function getMeta(html, name) {
  const patterns = [
    new RegExp(`<meta\\b[^>]*\\bname=["']${name}["'][^>]*\\bcontent=["']([^"']*)`, 'i'),
    new RegExp(`<meta\\b[^>]*\\bcontent=["']([^"']*)["'][^>]*\\bname=["']${name}["']`, 'i'),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) return decodeHtml(match[1]).trim();
  }
  return '';
}

function getTitle(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? stripTags(match[1]) : '';
}

function getCanonical(html) {
  const matches = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of matches) {
    if (/\brel=["'][^"']*canonical/i.test(tag)) {
      const href = tag.match(/href=["']([^"']+)/i);
      if (href) return decodeHtml(href[1]).trim();
    }
  }
  return '';
}

function canonicalKey(canonical) {
  if (!canonical) return '';
  try {
    return unquotePath(new URL(canonical, siteOrigin).pathname);
  } catch {
    return '';
  }
}

function hasNoindex(html) {
  const tag = html.match(metaRegex('robots'));
  return tag ? /noindex/i.test(tag[0]) : false;
}

function setRobots(html, value) {
  const tag = `<meta name="robots" content="${value}" />`;
  if (metaRegex('robots').test(html)) return html.replace(metaRegex('robots'), tag);
  return html.replace(/<\/head>/i, `  ${tag}\n</head>`);
}

function replaceMeta(html, name, value) {
  const encoded = escapeHtml(value);
  const tag = `<meta name="description" content="${encoded}" />`;
  if (name === 'description') {
    const patterns = [
      new RegExp(`<meta\\b[^>]*\\bname=["']description["'][^>]*>`, 'i'),
      new RegExp(`<meta\\b[^>]*\\bcontent=["'][^"']*["'][^>]*\\bname=["']description["'][^>]*>`, 'i'),
    ];
    for (const pattern of patterns) {
      if (pattern.test(html)) return html.replace(pattern, tag);
    }
    return html.replace(/<\/head>/i, `  ${tag}\n</head>`);
  }
  return html;
}

function replaceNamedMeta(html, attr, name, value) {
  const encoded = escapeHtml(value);
  const pattern = new RegExp(`<meta\\b[^>]*\\b${attr}=["']${name}["'][^>]*>`, 'i');
  if (!pattern.test(html)) return html;
  return html.replace(pattern, `<meta ${attr}="${name}" content="${encoded}" />`);
}

function stripBrandSuffix(title) {
  let value = title.trim();
  const suffixes = [
    /\s*[|–—-]\s*SENO(?:\s+Biotech)?(?:\s+Bird DNA Test(?:\s+Lab)?)?\s*$/i,
    /\s*[|–—-]\s*SENO(?:\s+Vogel-DNA-Test|\s+鳥類DNA検査|\s+鳥類DNA測試|\s+조류 DNA 검사|\s+テスト)?\s*$/i,
    /\s+[-–—]\s+SENO.*$/i,
  ];
  for (const suffix of suffixes) value = value.replace(suffix, '').trim();
  if (!value) return title.trim();
  return value.replace(/\s+/g, ' ').replace(/[|–—:;,]+$/, '').trim();
}

function fitTitle(value, max = 60) {
  let title = value.trim();
  if (title.length <= max) return title;
  let cut = title.slice(0, max);
  const boundary = cut.lastIndexOf(' ');
  if (boundary > 24) cut = cut.slice(0, boundary);
  cut = cut.replace(/[|–—:;,.\s]+$/, '').trim();
  return cut || title.slice(0, max).trim();
}

function sentenceParts(text) {
  return text
    .split(/(?<=[.!?])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

function fitLatinDescription(text, fallbackTitle) {
  let value = text.replace(/\s+/g, ' ').trim();
  if (!value) return '';
  const parts = sentenceParts(value);
  value = parts.slice(0, 3).join(' ');
  if (value.length > 155) {
    value = value.slice(0, 155);
    const boundary = value.lastIndexOf(' ');
    if (boundary > 120) value = value.slice(0, boundary);
  }
  value = value.replace(/[|–—:;,.\s]+$/, '').trim();
  if (value.length < 140) {
    const filler = `${fallbackTitle} — ${value}`.replace(/\s+/g, ' ').trim();
    value = filler.length >= 140 ? filler : `${filler} Read the full page for details.`;
  }
  if (value.length > 155) {
    value = value.slice(0, 155);
    const boundary = value.lastIndexOf(' ');
    if (boundary > 120) value = value.slice(0, boundary);
    value = value.replace(/[|–—:;,.\s]+$/, '').trim();
  }
  if (value.length < 140) {
    value = `${value} Learn more about this page.`.slice(0, 155).trim();
  }
  return value;
}

function fitCjkDescription(text, fallbackTitle, lang, min = 40, max = 90) {
  const chars = [...text.replace(/\s+/g, '')];
  if (!chars.length) return fallbackTitle;
  let value = chars.slice(0, max).join('');
  if (value.length < min) {
    const filler = lang.startsWith('ja')
      ? ' 鳥類DNA検査'
      : lang.startsWith('ko')
        ? ' 조류 DNA 검사'
        : ' 鳥類 DNA 檢測';
    value = `${fallbackTitle}${filler}${value}`;
  }
  if (lang.startsWith('zh') || lang.startsWith('ja') || lang.startsWith('ko')) {
    const current = (value.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
    if (current < min) {
      const filler = lang.startsWith('ja')
        ? '鳥類DNA検査キットの検出原理、検体、判定方法について説明します。'
        : lang.startsWith('ko')
          ? '조류 DNA 검사 키트의 검출 원리, 검체 및 결과 판독 방법을 안내합니다.'
          : '鳥類 DNA 檢測試劑盒的檢測原理、樣本類型與結果判讀說明。';
      value = `${filler}${value}`;
    }
  }
  return value.slice(0, 140);
}

function fitRussianDescription(text, fallbackTitle) {
  const words = text.replace(/\s+/g, ' ').trim().split(/\s+/).filter(Boolean);
  let value = words.slice(0, 28).join(' ');
  if (value.length < 90) value = `${fallbackTitle}. ${value}`.trim();
  const out = value.split(/\s+/).slice(0, 28).join(' ');
  return out.length >= 60 ? out : `${out} ${fallbackTitle}`.trim().split(/\s+/).slice(0, 28).join(' ');
}

function makeDescription(text, lang, title, type) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (type === 'commerce') return lang.startsWith('en') ? 'Review the items in your cart and continue to checkout.' : clean;
  if (type === 'account') return lang.startsWith('en') ? 'Sign in to view your account and order details.' : clean;
  if (!clean) return `${title}.`;
  if (lang.startsWith('ru')) return fitRussianDescription(clean, title);
  if (lang.startsWith('zh') || lang.startsWith('ja') || lang.startsWith('ko')) return fitCjkDescription(clean, title, lang);
  return fitLatinDescription(clean, title);
}

function enforceDescription(value, lang, title) {
  let out = (value || '').replace(/\s+/g, ' ').trim();
  if (lang.startsWith('ru')) {
    let words = out.match(/\p{L}+/gu) || [];
    if (words.length > 28) words = words.slice(0, 28);
    if (words.length < 18) words = `${title} ${words.join(' ')}`.match(/\p{L}+/gu)?.slice(0, 28) || [];
    out = words.join(' ');
    return out;
  }
  if (lang.startsWith('zh') || lang.startsWith('ja') || lang.startsWith('ko')) {
    let cjk = (out.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
    if (cjk < 40) {
      const filler = lang.startsWith('ja')
        ? '鳥類DNA検査キットの検出原理、検体、判定方法について説明します。'
        : lang.startsWith('ko')
          ? '조류 DNA 검사 키트의 검출 원리, 검체 및 결과 판독 방법을 안내합니다.'
          : '鳥類 DNA 檢測試劑盒的檢測原理、樣本類型與結果判讀說明。';
      out = `${filler}${out}`;
      cjk = (out.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
    }
    return out.slice(0, 140);
  }
  if (out.length < 140) out = `${out} Product and testing details.`;
  if (out.length > 155) {
    out = out.slice(0, 155);
    const boundary = out.lastIndexOf(' ');
    if (boundary > 120) out = out.slice(0, boundary);
  }
  out = out.replace(/[|–—:;,.\s]+$/, '').trim();
  if (out.length < 140) out = `${out} Learn more.`;
  return out;
}


function descriptionInRange(value, lang) {
  const text = value || '';
  if (!text) return false;
  if (lang.startsWith('ru')) {
    const words = text.match(/\p{L}+/gu) || [];
    return words.length >= 18 && words.length <= 28;
  }
  if (lang.startsWith('zh') || lang.startsWith('ja') || lang.startsWith('ko')) {
    const cjk = (text.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
    return cjk >= 40 && cjk <= 90;
  }
  return text.length >= 140 && text.length <= 155;
}

function parseHref(raw, baseKey) {
  const value = decodeHtml(raw);
  if (!value || /^(#|mailto:|tel:|javascript:|data:)/i.test(value)) return null;
  let url;
  try {
    url = new URL(value, `${siteOrigin}${baseKey === '/' ? '/' : `${baseKey}/`}`);
  } catch {
    return null;
  }
  if (!['birdstesting.com', 'www.birdstesting.com'].includes(url.hostname.toLowerCase())) return null;
  if (/\.(?:avif|css|eot|gif|ico|jpeg|jpg|js|json|mjs|mp3|mp4|otf|pdf|png|svg|ttf|txt|wav|webm|webp|woff|woff2|xml|zip)$/i.test(url.pathname)) return null;
  return { url, key: unquotePath(url.pathname) };
}

const manualMap = new Map([
  ['/es/sobre-la-prueba-del-sexo-de-las-aves', '/es/prueba-de-genero-de-aves-2'],
  ['/fr/sur-le-test-du-sexe-de-loiseau', '/fr/test-du-sexe-de-loiseau-2'],
  ['/it/sul-test-del-sesso-degli-uccelli', '/it/test-del-sesso-degli-uccelli-2'],
  ['/zh/關於鳥類性別測試', '/zh/鳥類性別測試-2'],
  ['/ko/조류-성별-테스트-정보', '/ko/새-성별-테스트-2'],
  ['/ja/鳥の性別検査について', '/ja/鳥の性別テスト2'],
  ['/pt/sobre-o-teste-de-genero-de-aves', '/pt/teste-de-genero-de-aves-2'],
  ['/ru/тест-на-определение-пола-птицы', '/ru/тест-на-определение-пола-птиц-2'],
  ['/de/marke/sanshi-biotech', '/brand/sanshi-biotech'],
  ['/es/marca/sanshi-biotech', '/brand/sanshi-biotech'],
  ['/fr/marque/sanshi-biotech', '/brand/sanshi-biotech'],
  ['/it/marchio/sanshi-biotech', '/brand/sanshi-biotech'],
  ['/pt/marca/sanshi-biotech', '/brand/sanshi-biotech'],
  ['/zh/品牌/三思生技', '/brand/sanshi-biotech'],
  ['/zh/品牌/番泻叶', '/brand/seno'],
  ['/ja/ブランド/三芝バイオテック', '/brand/sanshi-biotech'],
  ['/ko/브랜드/산시-바이오테크', '/brand/sanshi-biotech'],
  ['/ru/бренд/саньши-биотех', '/brand/sanshi-biotech'],
  ['/es/marca/seno', '/brand/seno'],
  ['/fr/nouvelles-de-lentreprise', '/company-news'],
  ['/it/notizie-sullazienda', '/company-news'],
  ['/zh/公司新聞', '/company-news'],
  ['/es/noticias-de-empresa', '/company-news'],
  ['/ko/회사-소식', '/company-news'],
  ['/ja/ニュース', '/company-news'],
  ['/pt/noticias-da-empresa', '/company-news'],
  ['/ru/новости-компании', '/company-news'],
  ['/es/prueba-de-adn-de-aves', '/es/venta-de-kits-de-analisis-de-adn-de-aves'],
  ['/fr/test-adn-oiseaux', '/fr/kits-de-test-adn-pour-oiseaux-a-vendre'],
  ['/it/test-del-dna-degli-uccelli', '/it/kit-per-il-test-del-dna-degli-uccelli-in-vendita'],
  ['/zh/鳥類-dna-測試', '/zh/鳥類-dna-檢測套件銷售'],
  ['/ko/조류-dna-테스트', '/ko/조류-dna-검사-키트-판매'],
  ['/ja/鳥類dna検査', '/ja/鳥類dna検査キット販売'],
  ['/pt/teste-de-dna-de-aves', '/pt/venda-de-kits-de-teste-de-dna-para-aves'],
  ['/ru/анализ-днк-птиц', '/ru/пцр-тест-днк-пола-птиц'],
  ['/es/prueba-de-genero-para-aves', '/es/prueba-de-genero-de-aves-2'],
  ['/fr/test-du-sexe-de-loiseau', '/fr/test-du-sexe-de-loiseau-2'],
  ['/it/test-del-sesso-degli-uccelli', '/it/test-del-sesso-degli-uccelli-2'],
  ['/zh/鳥類性別測試', '/zh/鳥類性別測試-2'],
  ['/ko/새-성별-테스트', '/ko/새-성별-테스트-2'],
  ['/ja/鳥の性別検査', '/ja/鳥の性別テスト2'],
  ['/pt/teste-de-genero-de-aves', '/pt/teste-de-genero-de-aves-2'],
  ['/ru/тест-на-определение-пола-птиц', '/ru/тест-на-определение-пола-птиц-2'],
  ['/fr/service-de-test-dadn-des-oiseaux', '/fr/service-de-test-dadn-pcr-pour-le-sexe-des-oiseaux'],
  ['/it/servizio-di-test-del-dna-degli-uccelli', '/it/servizio-di-test-pcr-del-dna-del-sesso-degli-uccelli'],
  ['/zh/鳥類-dna-測試服務', '/zh/鳥類性別-dna-pcr-測試服務'],
  ['/ko/조류-dna-검사-서비스', '/ko/조류-성별-dna-pcr-검사-서비스'],
  ['/ja/鳥のdna検査サービス', '/ja/鳥類の性別dna-pcr検査サービス'],
  ['/pt/servico-de-teste-de-dna-de-aves', '/pt/servico-de-teste-pcr-de-dna-de-genero-de-aves'],
  ['/ru/услуги-по-анализу-днк-птиц', '/ru/пцр-тест-днк-пола-птиц'],
  ['/es/servicio-de-pruebas-de-adn-de-aves', '/es/servicio-de-pruebas-pcr-de-adn-de-genero-para-aves'],
  ['/my-account/lost-password', '/my-account'],
]);

const paginationPattern = /\/(?:page|pagina|seite|ページ|페이지|страница|頁|页)\/\d+\/?$/i;

function languageHome(key) {
  const prefix = langPrefix(key);
  return prefix === 'en' ? '/' : `/${prefix}/`;
}

function resolveTarget(target) {
  if (routeKeys.has(target)) return target;
  const alias = aliasBySource.get(target);
  if (alias && routeKeys.has(alias)) return alias;
  const manual = manualMap.get(target);
  if (manual && routeKeys.has(manual)) return manual;
  if (paginationPattern.test(target)) {
    const base = target.replace(paginationPattern, '');
    if (routeKeys.has(base)) return base;
  }
  return languageHome(target);
}

const aliasBySource = new Map();
for (const page of pageByKey.values()) {
  const canonical = getCanonical(fs.readFileSync(path.join(dist, page.key === '/' ? 'index.html' : `${page.key.slice(1)}/index.html`), 'utf8'));
  const target = canonicalKey(canonical);
  if (target && target !== page.key && routeKeys.has(target)) aliasBySource.set(page.key, target);
}

// Build a per-page view once, before mutating HTML.
const pageInfo = new Map();
for (const page of manifest) {
  const key = unquotePath(page.path);
  const file = path.join(dist, key === '/' ? 'index.html' : `${key.slice(1)}/index.html`);
  const html = fs.readFileSync(file, 'utf8');
  const main = getMain(html);
  const text = stripTags(main);
  const metrics = textMetrics(text);
  const title = getTitle(html);
  const desc = getMeta(html, 'description');
  const canonical = getCanonical(html);
  pageInfo.set(key, {
    page,
    key,
    file,
    lang: page.lang || langOfKey(key),
    type: bodyType(html),
    title,
    desc,
    canonical,
    noindex: hasNoindex(html),
    main,
    text,
    h1Count: (html.match(/<h1\b/gi) || []).length,
    metrics,
  });
}

const transformed = new Map();
const brokenTargets = new Set();
let removedJsonBlocks = 0;
let repairedJsonPages = 0;
let productNodesRemoved = 0;

function parseJson(value) {
  try {
    return JSON.parse(decodeHtml(value).trim());
  } catch {
    return null;
  }
}

function walkJson(value, visitor) {
  if (Array.isArray(value)) {
    value.forEach((item) => walkJson(item, visitor));
    return;
  }
  if (!value || typeof value !== 'object') return;
  visitor(value);
  for (const child of Object.values(value)) walkJson(child, visitor);
}

function typeOf(value) {
  const t = value?.['@type'];
  return Array.isArray(t) ? t : t ? [t] : [];
}

function pruneJson(value) {
  if (Array.isArray(value)) {
    value = value.map(pruneJson).filter((item) => item !== null);
    return value.length ? value : null;
  }
  if (!value || typeof value !== 'object') return value;
  const types = typeOf(value);
  if (types.includes('Product') || types.includes('AggregateRating')) return null;
  delete value.certifications;
  delete value.aggregateRating;
  if (types.includes('Organization') && /^(your (brand|manufacturer)|ihr|su marca|votre marque|sua marca|il vostro|您的|ваше|브랜드|ブランド|メーカー|nombre del|nome do)/i.test(String(value.name || ''))) {
    return null;
  }
  for (const [key, child] of Object.entries(value)) {
    const pruned = pruneJson(child);
    if (pruned === null) {
      if (key === '@graph' || key === 'mainEntity' || key === 'itemListElement') delete value[key];
      else delete value[key];
    } else {
      value[key] = pruned;
    }
  }
  if (Object.keys(value).length <= 1 && value['@context']) return null;
  return value;
}

function normalizeJsonOrg(value) {
  walkJson(value, (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeOf(node).includes('Organization') && typeof node.name === 'string') {
      node.name = node.name
        .replace(/Zhangjiakou SENO Biotechnology Co[,.]? Ltd\.?/gi, canonicalOrg)
        .replace(/Zhangjiakou SENO Biotechnology Co\., Ltd\.?/gi, canonicalOrg);
    }
  });
  return value;
}

function removeProductMeta(html) {
  return html
    .replace(/<meta\b[^>]*\bproperty=["']product:[^"']*["'][^>]*>\s*/gi, '')
    .replace(/<meta\b[^>]*\bname=["']twitter:label[12]["'][^>]*>\s*/gi, '')
    .replace(/<meta\b[^>]*\bname=["']twitter:data[12]["'][^>]*>\s*/gi, '');
}

function rewriteProductJson(html) {
  return html.replace(
    /<script([^>]*application\/ld\+json[^>]*)>([\s\S]*?)<\/script>/gi,
    (full, attrs, body) => {
      const parsed = parseJson(body);
      if (!parsed) {
        removedJsonBlocks += 1;
        return '';
      }
      let pruned = pruneJson(parsed);
      if (!pruned) {
        removedJsonBlocks += 1;
        return '';
      }
      const before = JSON.stringify(parsed);
      const after = JSON.stringify(pruneJson(parsed));
      if (after === null || after === '{}') {
        productNodesRemoved += (before.match(/"@type"\s*:\s*"Product"/g) || []).length;
        removedJsonBlocks += 1;
        return '';
      }
      if (before !== after) {
        productNodesRemoved += (before.match(/"@type"\s*:\s*"Product"/g) || []).length;
      }
      pruned = normalizeJsonOrg(pruned);
      return `<script${attrs}>${JSON.stringify(pruned)}</script>`;
    },
  );
}

function ensureFallbackSchema(html, info) {
  const remaining = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => parseJson(match[1]))
    .filter(Boolean);
  if (remaining.length) return html;
  const fallback = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: info.title,
    url: absoluteUrl(info.key),
    description: info.desc,
    inLanguage: info.lang,
  };
  repairedJsonPages += 1;
  return html.replace(/<\/head>/i, `  <script type="application/ld+json">${JSON.stringify(fallback)}</script>\n</head>`);
}

function fixNestedMain(html) {
  const opens = [...html.matchAll(/<main\b[^>]*>/gi)];
  if (opens.length !== 2) return html;
  const closes = [...html.matchAll(/<\/main\s*>/gi)].filter((m) => m.index > opens[1].index);
  if (!closes.length) return html;
  const second = opens[1];
  const firstClose = closes[0];
  return `${html.slice(0, second.index)}<div${second[0].slice(5)}${html.slice(second.index + second[0].length, firstClose.index)}</div>${html.slice(firstClose.index + firstClose[0].length)}`;
}

function neutralizeForms(html) {
  let notedComments = false;
  let notedContact = false;
  return html.replace(/<form\b([^>]*)>/gi, (full, attrs) => {
    let next = full;
    if (/wp-comments-post\.php/i.test(attrs)) {
      next = next.replace(/\saction=["'][^"']*["']/i, ' action="#"');
      next = next.replace(/<form\b/i, '<form data-static-form="comments"');
      if (!notedComments) {
        notedComments = true;
        return `<p class="static-form-note" role="note" style="border-left:4px solid #b7791f;background:#fffaf0;padding:12px 14px;margin:16px 0;font-size:14px;line-height:1.55">Comments are read-only in this static archive. Please use the contact details on this page to reach the laboratory.</p>${next}`;
      }
      return next;
    }
    if (/fluentform|fluent_form|frm-fluent-form/i.test(attrs)) {
      next = next.replace(/<form\b/i, '<form data-static-form="contact"');
      if (!notedContact) {
        notedContact = true;
        return `<p class="static-form-note" role="note" style="border-left:4px solid #b7791f;background:#fffaf0;padding:12px 14px;margin:16px 0;font-size:14px;line-height:1.55">This static archive cannot process form submissions. Please use the contact details shown on this page.</p>${next}`;
      }
      return next;
    }
    return next;
  });
}

function rewriteHreflang(html, info, allAlt) {
  const tags = [...html.matchAll(/<link\b[^>]*\brel=["'][^"']*alternate[^"']*["'][^>]*>/gi)];
  const kept = [];
  for (const match of tags) {
    const tag = match[0];
    const codeMatch = tag.match(/hreflang=["']([^"']+)/i);
    const hrefMatch = tag.match(/href=["']([^"']+)/i);
    if (!codeMatch || !hrefMatch) continue;
    const code = decodeHtml(codeMatch[1]).trim();
    if (!fullCodes.has(code)) continue;
    const target = canonicalKey(decodeHtml(hrefMatch[1]));
    if (!target || !routeKeys.has(target)) continue;
    if (code !== 'x-default') {
      const expectedBase = code.split('-')[0].toLowerCase();
      const targetPrefix = langPrefix(target);
      if (targetPrefix !== expectedBase) continue;
    }
    kept.push({ code, target });
  }
  const byCode = new Map();
  for (const item of kept) {
    if (!byCode.has(item.code)) byCode.set(item.code, item);
  }
  const sourceLang = langPrefix(info.key);
  const reciprocal = [];
  for (const item of byCode.values()) {
    if (item.code === 'x-default') {
      reciprocal.push(item);
      continue;
    }
    const targetAlt = allAlt.get(item.target) || [];
    const targetBase = langPrefix(item.target);
    const back = targetAlt.some((alt) => alt.code !== 'x-default' && langPrefix(alt.target) === sourceLang && alt.target === info.key);
    if (back) reciprocal.push(item);
  }
  const serialized = reciprocal
    .map((item) => `<link rel="alternate" hreflang="${escapeHtml(item.code)}" href="${escapeHtml(absoluteUrl(item.target))}"/>`)
    .join('\n');
  return html.replace(/<link\b[^>]*\brel=["'][^"']*alternate[^"']*["'][^>]*>\s*/gi, '').replace('</head>', `${serialized}\n</head>`);
}

function collectAlt(html) {
  const out = [];
  for (const match of html.matchAll(/<link\b[^>]*\brel=["'][^"']*alternate[^"']*["'][^>]*>/gi)) {
    const code = match[0].match(/hreflang=["']([^"']+)/i);
    const href = match[0].match(/href=["']([^"']+)/i);
    if (!code || !href) continue;
    const target = canonicalKey(decodeHtml(href[1]));
    if (target) out.push({ code: decodeHtml(code[1]).trim(), target });
  }
  return out;
}

// First pass metadata (needed for titles/descriptions) and alt graph.
const altGraph = new Map();
for (const info of pageInfo.values()) {
  altGraph.set(info.key, collectAlt(fs.readFileSync(info.file, 'utf8')));
}

const titleSeen = new Map();
const descSeen = new Map();

for (const info of pageInfo.values()) {
  let html = fs.readFileSync(info.file, 'utf8');
  const originalTitle = info.title;
  const firstH1Match = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const firstH1Text = firstH1Match ? stripTags(firstH1Match[1]).replace(/\s+/g, ' ').trim() : '';
  const h1Usable = firstH1Text.length >= 8
    && firstH1Text.length <= 140
    && !/^(home|accueil|inicio|startseite|casa|главная|ホーム|홈|首頁|首页|contact|kontakt|contacto|contato)$/i.test(firstH1Text);
  const baseTitle = h1Usable
    ? firstH1Text
    : stripBrandSuffix(originalTitle) || stripTags(info.main).slice(0, 80) || 'SENO Bird DNA Test';
  const desiredTitleBase = fitTitle(baseTitle);

  // H1: only convert extra H1s in main; missing H1 is inserted outside <main>
  const h1Matches = [...html.matchAll(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi)];
  if (h1Matches.length > 1) {
    let seen = 0;
    html = html.replace(/<h1(\b[^>]*)>([\s\S]*?)<\/h1>/gi, (full, attrs, body) => {
      seen += 1;
      return seen === 1 ? full : `<h2${attrs}>${body}</h2>`;
    });
  } else if (h1Matches.length === 0) {
    const h1 = `<h1 class="entry-title remediated-page-title">${escapeHtml(baseTitle)}</h1>`;
    if (/<main\b[^>]*>/i.test(html)) {
      html = html.replace(/(<main\b[^>]*>)/i, `${h1}\n$1`);
    } else {
      html = html.replace(/<\/body>/i, `${h1}\n</body>`);
    }
  }

  // JSON-LD: drop Product/placeholder nodes, remove broken blocks, normalize org names
  html = fixNestedMain(html);
  html = rewriteProductJson(html);
  html = ensureFallbackSchema(html, info);
  html = removeProductMeta(html);

  // Normalize English legal-name variants inside JSON-LD only; do not rewrite
  // visible source copy, so the mirror's content parity remains auditable.

  // Internal links: aliases and broken targets to existing canonical pages.
  html = html.replace(/<a\b([^>]*?)\bhref=["']([^"']+)["']([^>]*)>/gi, (full, pre, href, post) => {
    const parsed = parseHref(href, info.key);
    if (!parsed) return full;
    let target = parsed.key;
    if (aliasBySource.has(target)) target = aliasBySource.get(target);
    if (!routeKeys.has(target)) {
      brokenTargets.add(target);
      target = resolveTarget(target);
    }
    const url = urlByKey.get(target) ? new URL(urlByKey.get(target)) : new URL(encodedPath(target), siteOrigin);
    const newPath = url.pathname;
    if (newPath === parsed.url.pathname) return full;
    return `<a${pre}href="${escapeHtml(newPath + parsed.url.search + parsed.url.hash)}"${post}>`;
  });

  // Metadata: title, description, OG/Twitter mirrors.
  const titleKey = `${info.lang}\u0000${desiredTitleBase}`;
  let finalTitle = desiredTitleBase;
  if (titleSeen.has(titleKey)) {
    const count = titleSeen.get(titleKey) + 1;
    titleSeen.set(titleKey, count);
    const suffix = info.key.match(/\/(?:page|pagina|seite|ページ|페이지|страница|頁|页)\/(\d+)/i)?.[1]
      ? ` - Page ${info.key.match(/\/(?:page|pagina|seite|ページ|페이지|страница|頁|页)\/(\d+)/i)[1]}`
      : ` - ${baseTitle.split(/\s+/).slice(-2).join(' ')}`;
    finalTitle = fitTitle(`${desiredTitleBase}${suffix}`);
  } else {
    titleSeen.set(titleKey, 1);
  }
  if (!finalTitle || finalTitle.length < 8) finalTitle = fitTitle(originalTitle) || 'SENO Bird DNA Test';

  const descKey = `${info.lang}\u0000${info.desc}`;
  let finalDesc = info.desc;
  if (!descriptionInRange(finalDesc, info.lang) || descSeen.has(descKey)) {
    finalDesc = makeDescription(info.text, info.lang, finalTitle, info.type);
  }
  finalDesc = enforceDescription(finalDesc, info.lang, finalTitle);
  if (descSeen.has(`${info.lang}\u0000${finalDesc}`)) {
    finalDesc = makeDescription(`${info.text} ${baseTitle}`, info.lang, finalTitle, info.type);
    finalDesc = enforceDescription(finalDesc, info.lang, finalTitle);
  }
  descSeen.set(`${info.lang}\u0000${finalDesc}`, info.key);

  html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title>${escapeHtml(finalTitle)}</title>`);
  html = replaceMeta(html, 'description', finalDesc);
  html = replaceNamedMeta(html, 'property', 'og:title', finalTitle);
  html = replaceNamedMeta(html, 'property', 'og:description', finalDesc);
  html = replaceNamedMeta(html, 'name', 'twitter:title', finalTitle);
  html = replaceNamedMeta(html, 'name', 'twitter:description', finalDesc);
  info.title = finalTitle;
  info.desc = finalDesc;

  // hreflang: remove short codes, missing targets, and non-reciprocal pairs.
  html = rewriteHreflang(html, info, altGraph);
  html = neutralizeForms(html);

  transformed.set(info.key, html);
}

// Pagination and canonical aliases are not independent indexable pages.
const paginationPages = new Set();
const conversionPages = new Set();
for (const info of pageInfo.values()) {
  if (paginationPattern.test(info.key)) paginationPages.add(info.key);
  if (/thank-you|merci|gracias|dankeschon|obrigado|grazie|サンキュー|감사합니다|謝謝|спасибо|дзякуй/i.test(info.key)) conversionPages.add(info.key);
}

for (const info of pageInfo.values()) {
  let html = transformed.get(info.key);
  if (aliasBySource.has(info.key) || paginationPages.has(info.key) || conversionPages.has(info.key)) {
    html = setRobots(html, 'noindex, follow');
    info.noindex = true;
    if (paginationPages.has(info.key)) {
      const currentCanonical = getCanonical(html);
      const currentKey = canonicalKey(currentCanonical);
      if (currentKey !== info.key) {
        const self = absoluteUrl(info.key);
        html = html.replace(/<link\b[^>]*\brel=["'][^"']*canonical[^"']*["'][^>]*>/i, `<link rel="canonical" href="${escapeHtml(self)}" />`);
      }
    }
  }
  if (!getCanonical(html)) {
    html = html.replace(/<\/head>/i, `  <link rel="canonical" href="${escapeHtml(absoluteUrl(info.key))}"/>\n</head>`);
  }
  transformed.set(info.key, html);
}

// Write transformed HTML.
for (const [key, html] of transformed) {
  fs.writeFileSync(pageInfo.get(key).file, html);
}

// Sitemap: only indexable, self-canonical pages.
const sitemapKeys = [];
for (const info of pageInfo.values()) {
  if (info.noindex) continue;
  const html = transformed.get(info.key);
  const canonical = getCanonical(html);
  const target = canonicalKey(canonical);
  if (target !== info.key) continue;
  sitemapKeys.push(info.key);
}
const sitemapUrls = sitemapKeys.map((key) => `  <url><loc>${absoluteUrl(key)}</loc><lastmod>${sitemapLastmod}</lastmod></url>`).join('\n');
fs.writeFileSync(path.join(dist, 'sitemap-0.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`);
const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${siteOrigin}/sitemap-0.xml</loc><lastmod>${sitemapLastmod}</lastmod></sitemap></sitemapindex>\n`;
fs.writeFileSync(path.join(dist, 'sitemap-index.xml'), sitemapIndex);
fs.writeFileSync(path.join(dist, 'sitemap_index.xml'), sitemapIndex);

// Redirect map for aliases and unresolved source paths.
const redirects = new Map();
for (const [source, target] of aliasBySource) redirects.set(source, target);
for (const source of brokenTargets) redirects.set(source, resolveTarget(source));
const redirectLines = [...redirects.entries()]
  .filter(([source, target]) => source !== target)
  .map(([source, target]) => `${encodeURI(pagePath(source))} ${encodeURI(pagePath(target))} 301`);
fs.writeFileSync(path.join(dist, '_redirects'), `${redirectLines.join('\n')}\n`);

// llms.txt and markdown sidecars.
const visiblePages = [...pageInfo.values()].filter((info) => !info.noindex && canonicalKey(getCanonical(transformed.get(info.key))) === info.key);
const llmsLines = [
  '# birdstesting.com',
  '',
  '> Bird DNA testing services and kits from Zhangjiakou SENO Biotechnology Co., Ltd. The site covers avian DNA testing, racing-pigeon performance, pathogen testing, sample guidance, and product documentation in ten languages.',
  '',
  `## Pages (${visiblePages.length})`,
  '',
];
for (const info of visiblePages) {
  llmsLines.push(`- [${info.title}](${absoluteUrl(info.key)}): ${info.desc}`);
}
fs.writeFileSync(path.join(dist, 'llms.txt'), `${llmsLines.join('\n')}\n`);

let sidecars = 0;
for (const info of pageInfo.values()) {
  if (info.noindex) continue;
  const canonical = canonicalKey(getCanonical(transformed.get(info.key)));
  if (canonical !== info.key) continue;
  const dir = path.dirname(info.file);
  fs.writeFileSync(path.join(dir, 'index.md'), `# ${info.title}\n\nURL: ${absoluteUrl(info.key)}\n\n${info.text}\n`);
  sidecars += 1;
}

// Markdown content-type rules.
const headersFile = path.join(dist, '_headers');
let headers = fs.existsSync(headersFile) ? fs.readFileSync(headersFile, 'utf8') : '';
if (!/\/index\.md/.test(headers)) {
  headers += '\n/index.md\n  Content-Type: text/markdown; charset=utf-8\n\n/*/index.md\n  Content-Type: text/markdown; charset=utf-8\n';
}
fs.writeFileSync(headersFile, headers);

// Replace LiteSpeed's unresolved css "undefined" URLs in mirrored stylesheets.
for (const file of walkFiles(path.join(dist, 'wp-content'))) {
  if (!file.endsWith('.css')) continue;
  const css = fs.readFileSync(file, 'utf8');
  if (css.includes('/wp-content/litespeed/css/undefined')) {
    fs.writeFileSync(file, css.replace(/url\(\s*(?:https?:\/\/birdstesting\.com)?\/wp-content\/litespeed\/css\/undefined\s*\)/g, 'url("data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==")'));
  }
}

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

// A more useful static 404 while keeping noindex and no sitemap inclusion.
const home = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const homeCss = (home.match(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/i) || [''])[0];
const notFound = `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, follow">
<title>Page Not Found | SENO Bird DNA Test</title>
${homeCss}
<style>body{margin:0;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f7f7f2;color:#1e1e1e}.wrap{max-width:820px;margin:0 auto;padding:64px 24px}h1{font-size:clamp(2rem,5vw,3.6rem);line-height:1.05;margin:0 0 1rem}.lede{font-size:1.1rem;line-height:1.65;max-width:60ch}.links{display:flex;flex-wrap:wrap;gap:12px;margin-top:2rem}.links a{padding:12px 18px;border:1px solid #1e1e1e;text-decoration:none;color:#1e1e1e}.links a:hover{background:#1e1e1e;color:#fff}</style>
</head>
<body>
<main class="wrap">
<p style="letter-spacing:.16em;text-transform:uppercase;font-size:.78rem">404</p>
<h1>Page not found</h1>
<p class="lede">The address may be outdated, or a link may point to a page that has moved. Use one of the entry points below.</p>
<nav class="links" aria-label="Recovery links">
<a href="/">Home</a>
<a href="/bird-dna-testing-kits-for-sale/">Bird DNA testing kits</a>
<a href="/bird-dna-test/">Bird DNA test</a>
<a href="/contact/">Contact</a>
</nav>
</main>
</body>
</html>
`;
fs.writeFileSync(path.join(dist, '404.html'), notFound);

console.log(`Remediation complete: ${pageInfo.size} pages, ${sitemapKeys.length} sitemap URLs, ${visiblePages.length} llms entries, ${sidecars} sidecars.`);
console.log(`Removed JSON blocks: ${removedJsonBlocks}; removed Product nodes: ${productNodesRemoved}; fallback schema pages: ${repairedJsonPages}; redirects: ${redirects.size}.`);
