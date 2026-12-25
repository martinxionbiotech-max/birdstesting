#!/usr/bin/env node
/**
 * Post-build audit fixes for the birdstesting.com static mirror.
 *
 * Runs after scripts/remediate.mjs and scripts/inject-theme.mjs.
 * It does not rewrite src/html; all output changes are build-layer and repeatable.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const publicDir = path.join(root, 'public');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/data/pages.json'), 'utf8'));
const SITE = 'https://birdstesting.com';
const LOGO_URL = `${SITE}/wp-content/uploads/2025/05/LOGO.png`;
const LOGO_REAL_URL = `${SITE}/wp-content/uploads/2025/05/cropped-LOGO-192x192.png`;
const OG_DEFAULT = `${SITE}/theme/og-default.png`;
const AUTHOR_BAD = /https:\/\/birdstesting\.com\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?author\/martin2024\/?/i;

const langNames = { en:'en-US', fr:'fr-FR', de:'de-DE', it:'it-IT', zh:'zh-TW', es:'es-ES', ko:'ko-KR', ja:'ja', pt:'pt-BR', ru:'ru-RU' };

function decodeHtml(value='') {
  return value
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Number.parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&hellip;/g, '…').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–')
    .replace(/&copy;/g, '©').replace(/&rsquo;/g,'’').replace(/&lsquo;/g,'‘').replace(/&ldquo;/g,'“').replace(/&rdquo;/g,'”');
}
function escapeHtml(value='') {
  return String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}
function stripTags(value='') {
  return decodeHtml(value.replace(/<(script|style|noscript|svg|iframe|form)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
    .replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();
}
function unquotePath(value='') {
  try { return decodeURIComponent(value).replace(/\/$/,'') || '/'; } catch { return value.replace(/\/$/,'') || '/'; }
}
function pathForKey(key) { return key === '/' ? path.join(dist,'index.html') : path.join(dist, key.slice(1), 'index.html'); }
function typeOf(html) {
  const b = html.match(/<body\b[^>]*class=["']([^"']*)["']/i);
  const c = new Set((b?.[1]||'').split(/\s+/));
  if (c.has('woocommerce-cart') || c.has('woocommerce-checkout')) return 'commerce';
  if (c.has('woocommerce-account')) return 'account';
  if (c.has('single-product')) return 'product';
  if (c.has('single-post')) return 'post';
  if (c.has('home')) return 'home';
  if (['archive','post-type-archive','tax-product_cat','blog','paged'].some(x=>c.has(x))) return 'archive';
  if (c.has('page')) return 'page';
  return 'other';
}
function langOfKey(key) {
  const first = key.split('/').filter(Boolean)[0];
  return langNames[first] || 'en-US';
}
function langKind(lang) {
  if (lang.startsWith('ru')) return 'ru';
  if (lang.startsWith('zh') || lang.startsWith('ja') || lang.startsWith('ko')) return 'cjk';
  return 'latin';
}
function hasNoindex(html) {
  const m = html.match(/<meta\b[^>]*name=["']robots["'][^>]*content=["']([^"']*)/i);
  return m ? /noindex/i.test(m[1]) : false;
}
function getAttr(tag, name) {
  const m = tag.match(new RegExp("\b" + name + "\s*=\s*[\"']([^\"']*)", 'i'));
  return m ? decodeHtml(m[1]).trim() : '';
}
function getTitle(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? stripTags(m[1]) : '';
}
function getMeta(html, name) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    if (new RegExp("\bname\s*=\s*[\"']" + name + "[\"']", 'i').test(tag)) {
      const c = getAttr(tag, 'content'); if (c) return c;
    }
  }
  return '';
}
function setDescription(html, value) {
  const tag = `<meta name="description" content="${escapeHtml(value)}" />`;
  const patterns = [
    /<meta\b[^>]*\bname=["']description["'][^>]*>/i,
    /<meta\b[^>]*\bcontent=["'][^"']*["'][^>]*\bname=["']description["'][^>]*>/i,
  ];
  for (const p of patterns) if (p.test(html)) return html.replace(p, tag);
  return html.replace(/<\/head>/i, `  ${tag}\n</head>`);
}
function setNamedMeta(html, attr, name, value) {
  const tag = new RegExp(`<meta\b[^>]*\b${attr}=["']${name}["'][^>]*>`, 'i');
  if (!tag.test(html)) return html;
  return html.replace(tag, `<meta ${attr}="${name}" content="${escapeHtml(value)}" />`);
}
function setPropertyMeta(html, property, value) {
  const tag = new RegExp(`<meta\b[^>]*\bproperty=["']${property}["'][^>]*>`, 'i');
  if (!tag.test(html)) return html;
  return html.replace(tag, `<meta property="${property}" content="${escapeHtml(value)}" />`);
}

function mainInner(html) {
  const open = html.search(/<main\b[^>]*>/i);
  if (open < 0) return html;
  const m = html.slice(open).match(/^<main\b[^>]*>/i);
  const end = html.toLowerCase().lastIndexOf('</main>');
  if (!m || end < open) return html;
  return html.slice(open + m[0].length, end);
}

function findBalancedDiv(html, classSubstr) {
  const re = new RegExp(`<div\b[^>]*class=["'][^"']*${classSubstr.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}[^"']*["'][^>]*>`, 'i');
  const m = html.match(re);
  if (!m) return '';
  const start = m.index + m[0].length;
  let depth = 1;
  const divRe = /<\/?div\b[^>]*>/gi;
  divRe.lastIndex = start;
  let dm;
  while ((dm = divRe.exec(html))) {
    if (/^<\//.test(dm[0])) depth -= 1; else depth += 1;
    if (depth === 0) return html.slice(start, dm.index);
  }
  return html.slice(start);
}

function contentHtml(html, type) {
  if (type === 'product') {
    const desc = findBalancedDiv(html, 'woocommerce-Tabs-panel--description');
    if (desc) return desc;
  }
  if (type === 'post' || type === 'page' || type === 'home' || type === 'archive') {
    const c = findBalancedDiv(html, 'entry-content');
    if (c) return c;
  }
  return mainInner(html);
}

function cleanLinesFromHtml(fragment, lang, title) {
  let s = fragment
    .replace(/<(script|style|noscript|svg|iframe|form|nav|header|footer|button)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<p\b[^>]*class=["'][^"']*static-form-note[^"']*["'][^>]*>[\s\S]*?<\/p>/gi, ' ')
    .replace(/<h[1-6]\b[^>]*>[\s\S]*?<\/h[1-6]>/gi, '\n');
  s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|tr|td|th|div|section|article|blockquote)>/gi, '\n');
  s = s.replace(/<[^>]+>/g, ' ');
  const normTitle = title.replace(/\s+/g, ' ').trim().toLowerCase();
  const junk = [
    /^(category|brand|description|reviews?|about bird gender test|company news|home|contact|kontakt|contatto|contacto|contato|контакты|連絡|聯絡|お問い合わせ|연락처)\b/i,
    /\bReviews?\s*\(\s*0\s*\)/i,
    /\bBy Dr\.?\s*Wang\b/i,
    /\bBe the first to review\b/i,
    /\bYour email address will not be published\b/i,
    /\bSave my name, email\b/i,
    /\bRead more\b/i,
    /\bContinue Loading Done\b/i,
    /\bAdd to cart\b/i,
    /\bRelated products\b/i,
    /\bYou may also like\b/i,
    /\bPosted on\b/i,
    /^Author:\s/i,
    /^Unlock\b/i,
    /^Company News\b/i,
    /^About\b/i,
    /^Auteur\s*:/i,
    /^Autor\s*:/i,
    /^Autor\s*:/i,
    /^作者\s*[:：]/i,
    /^著者\s*[:：]/i,
    /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+20\d\d\b/,
    /\b(?:Janvier|Février|Mars|Avril|Mai|Juin|Juillet|Août|Septembre|Octobre|Novembre|Décembre)\s+\d{1,2}/i,
    /\b(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+\d{1,2}/i,
    /\b(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s+\d{1,2}/i,
    /^\s*(?:https?:|\/\/)/i,
    /^\s*(?:Skip to content|Toggle Menu|Search|Menu)\b/i,
  ];
  const lines = [];
  for (let line of s.split('\n')) {
    line = line.replace(/\s+/g, ' ').trim().replace(/^[.,;:，。；：\s]+/, '');
    if (!line) continue;
    const minLen = langKind(lang) === 'cjk' ? 14 : 45;
    if (line.length < minLen) continue;
    let lower = line.toLowerCase();
    if (normTitle && lower === normTitle) continue;
    if (normTitle && lower.startsWith(normTitle + ' ')) line = line.slice(title.trim().length).trim();
    if (!line) continue;
    if (junk.some(r => r.test(line))) continue;
    if (/^[\d\s.,:;|·•\-–—]+$/.test(line)) continue;
    // Prefer complete prose lines from the body; skip hero labels and link-list lines.
    if (!/[.!?。！？]$/.test(line)) continue;
    lines.push(line);
  }
  return [...new Set(lines)];
}

function splitSentences(text, lang) {
  let parts;
  if (langKind(lang) === 'cjk') parts = text.split(/(?<=[。！？!?])/u);
  else parts = text.split(/(?<=[.!?])\s+/u);
  return parts.map(p => p.replace(/\s+/g, ' ').trim().replace(/^[.,;:，。；：\s]+/, '')).filter(Boolean);
}

const shortFiller = {
  en: 'SENO Bird DNA Test provides avian DNA testing information.',
  fr: 'SENO Bird DNA Test fournit des informations sur les tests ADN aviaires.',
  de: 'SENO Bird DNA Test bietet Informationen zu Vogel-DNA-Tests.',
  it: 'SENO Bird DNA Test offre informazioni sui test del DNA aviario.',
  es: 'SENO Bird DNA Test ofrece información sobre pruebas de ADN aviar.',
  pt: 'SENO Bird DNA Test oferece informações sobre testes de DNA aviário.',
  ru: 'SENO Bird DNA Test предоставляет информацию о ДНК-тестах птиц.',
  zh: 'SENO Bird DNA Test 提供禽鳥 DNA 檢測資訊。',
  ja: 'SENO Bird DNA Test が鳥類 DNA 検査の情報を提供します。',
  ko: 'SENO Bird DNA Test가 조류 DNA 검사 정보를 제공합니다.',
};
const longFiller = {
  en: 'Browse avian DNA testing services, test kits, sample guidance and laboratory contact information from SENO Bird DNA Test.',
  fr: 'Découvrez les services de tests ADN aviaires, les kits, le guide d’échantillonnage et les coordonnées du laboratoire SENO Bird DNA Test.',
  de: 'Entdecken Sie Vogel-DNA-Testings, Testkits, Probenahmehinweise und Kontaktinformationen des Labors SENO Bird DNA Test.',
  it: 'Scopri i servizi di test del DNA aviario, i kit, la guida ai campioni e i contatti del laboratorio SENO Bird DNA Test.',
  es: 'Descubra los servicios de pruebas de ADN aviar, los kits, la guía de muestras y los datos de contacto del laboratorio SENO Bird DNA Test.',
  pt: 'Conheça os serviços de testes de DNA aviário, os kits, o guia de amostras e os contatos do laboratório SENO Bird DNA Test.',
  ru: 'Услуги ДНК-тестирования птиц, наборы для тестов, рекомендации по взятию образцов и контакты лаборатории SENO Bird DNA Test.',
  zh: '了解 SENO Bird DNA Test 的禽鳥 DNA 檢測服務、檢測試劑盒、採樣指南與實驗室聯絡資訊。',
  ja: 'SENO Bird DNA Test の鳥類 DNA 検査サービス、検査キット、検体採取ガイド、実験室の連絡先をご確認ください。',
  ko: 'SENO Bird DNA Test의 조류 DNA 검사 서비스, 테스트 키트, 검체 수집 안내 및 실험실 연락처를 확인하세요.',
};
function ensureTerminal(s, lang) {
  s = s.trim().replace(/[|–—:;,\s]+$/,'');
  if (!s) return s;
  if (!/[.!?。！？]$/.test(s)) s += (langKind(lang) === 'cjk' ? '。' : '.');
  return s;
}

function trimToMax(text, kind, max, lang) {
  text = text.replace(/\s+/g, ' ').trim();
  if (kind === 'cjk') {
    if (text.replace(/\s+/g, '').length <= max) return text;
    let cut = text.slice(0, max - 1);
    const idx = Math.max(cut.lastIndexOf('，'), cut.lastIndexOf('、'), cut.lastIndexOf('；'), cut.lastIndexOf(','));
    if (idx > 10) cut = cut.slice(0, idx);
    return cut.replace(/[，、；,\s]+$/,'') + '。';
  }
  if (text.length <= max) return text;
  // Prefer a clause boundary; otherwise a word boundary.
  let cut = text.slice(0, max - 1);
  const clause = Math.max(cut.lastIndexOf('; '), cut.lastIndexOf(', '), cut.lastIndexOf(' — '));
  if (clause > max * 0.5) cut = cut.slice(0, clause);
  else {
    const sp = cut.lastIndexOf(' ');
    if (sp > max * 0.5) cut = cut.slice(0, sp);
  }
  cut = cut.replace(/[|–—:;,\s]+$/,'').trim();
  if (!/[.!?]$/.test(cut)) cut += '.';
  return cut;
}

function wordCountRu(s) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

function fitToRange(text, lang, title, type) {
  const kind = langKind(lang);
  const prefix = lang.split('-')[0];
  const suffix = shortFiller[prefix] || shortFiller.en;
  const brandTail = 'SENO Bird DNA Test.';
  title = title.replace(/\s+/g, ' ').trim();
  text = text.replace(/\s+/g, ' ').trim().replace(/^[.,;:，。；：\s]+/, '');
  if (!text) return '';
  if (kind === 'cjk') {
    const count = s => s.replace(/\s+/g, '').length;
    let out = text;
    if (!/[。！？!?]$/.test(out)) out = out.replace(/[^。！？!?]*$/, '') || out;
    if (!/[。！？!?]$/.test(out)) out += '。';
    if (count(out) > 90) out = trimToMax(out, kind, 90, lang);
    if (count(out) < 40) {
      let cand = (out + suffix).replace(/\s+/g, '');
      if (count(cand) > 90) cand = trimToMax(out, kind, 90 - count(suffix) - 1, lang) + suffix;
      out = cand;
    }
    if (count(out) > 90) out = trimToMax(out, kind, 90, lang);
    return ensureTerminal(out, lang);
  }
  if (kind === 'ru') {
    const sents = splitSentences(text, lang);
    const good = sents.find(s => wordCountRu(s) >= 18 && wordCountRu(s) <= 28);
    if (good) return ensureTerminal(good, lang);
    let built = '';
    for (const sent of sents) {
      const cand = (built + ' ' + sent).trim();
      if (wordCountRu(cand) <= 28) built = cand;
      if (wordCountRu(built) >= 18) break;
    }
    if (!built) built = sents[0] || text;
    if (wordCountRu(built) < 18) {
      const lf = longFiller[prefix] || longFiller.en;
      for (const tail of [suffix, lf, brandTail]) {
        const cand = (built + ' ' + tail).trim();
        if (wordCountRu(cand) <= 28) built = cand;
        if (wordCountRu(built) >= 18) break;
      }
    }
    if (wordCountRu(built) < 18) built = `${built} ${(longFiller[prefix] || longFiller.en)}`.trim();
    if (wordCountRu(built) > 28) {
      let words = built.split(/\s+/).slice(0, 28).join(' ').replace(/[|–—:;,\s]+$/,'');
      built = words + (/[.!?]$/.test(words) ? '' : '.');
    }
    return ensureTerminal(built, lang);
  }
  // Latin: prefer complete sentences; never cut a sentence mid-clause.
  const sents = splitSentences(text, lang).filter(s => s.length >= 20 && s.length <= 240 && !/(?:\b(?:from|with|for|and|or|to|of|the|a|an|in|on|by|as|at|is|are|that|which)|bietet|ofrece|offre|fornisce|oferece)\s*[.!?]$/i.test(s));
  const min = 140, max = 155;
  const ok = s => s.length >= min && s.length <= max;
  for (let i = 0; i < Math.min(sents.length, 5); i++) {
    let built = '';
    for (let j = i; j < Math.min(sents.length, i + 3); j++) {
      const cand = (built + ' ' + sents[j]).trim();
      if (cand.length > max) break;
      built = cand;
      if (ok(built)) return ensureTerminal(built, lang);
    }
  }
  const lf = longFiller[prefix] || longFiller.en;
  for (const s of sents.slice(0, 10)) {
    const base = s.replace(/[.!?]$/, '');
    const forms = [
      s,
      `${title}: ${s}`,
      `${s} ${suffix}`,
      `${s} ${brandTail}`,
      `${s} ${suffix} ${brandTail}`,
      `${title}: ${s} ${brandTail}`,
    ];
    for (const f of forms) {
      const cand = ensureTerminal(f.replace(/\s+/g, ' ').trim(), lang);
      if (ok(cand)) return cand;
    }
  }
  const fallbacks = [
    `${title}: ${lf}`,
    `${title}. ${lf}`,
    `${lf} ${brandTail}`,
    `${lf} ${suffix}`,
    `${title}: ${suffix} ${brandTail}`,
    `${title}. ${suffix} ${brandTail}`,
    `${lf} ${suffix} ${brandTail}`,
  ];
  for (const f of fallbacks) {
    const cand = ensureTerminal(f.replace(/\s+/g, ' ').trim(), lang);
    if (ok(cand)) return cand;
  }
  // Shorten only the title to fit a complete sentence; do not cut clauses.
  const titleBases = [`${lf}`, `${suffix} ${brandTail}`, `${suffix}`, lf];
  for (const tb of titleBases) {
    const room = max - tb.length - 2;
    if (room < 12) continue;
    let t = title;
    if (t.length > room) {
      t = t.slice(0, room);
      const sp = t.lastIndexOf(' ');
      if (sp > 8) t = t.slice(0, sp);
      t = t.replace(/[|–—:;,.\\s]+$/,'');
    }
    for (const cand of [`${t}. ${tb}`, `${t}: ${tb}`]) {
      const x = ensureTerminal(cand.replace(/\s+/g,' ').trim(), lang);
      if (ok(x)) return x;
    }
  }
  const learnMap = { en:'Learn more.', fr:'En savoir plus.', de:'Mehr erfahren.', it:'Scopri di più.', es:'Más información.', pt:'Saiba mais.' };
  const learn = learnMap[prefix] || 'Learn more.';
  const finalCandidates = [
    `${lf} ${brandTail} ${learn}`,
    `${lf} ${brandTail}`,
    `${lf} ${learn}`,
    `${title}. ${lf}`,
    `${title}: ${lf}`,
    `${title}. ${suffix} ${brandTail} ${learn}`,
  ];
  for (let f of finalCandidates) {
    let cand = ensureTerminal(f.replace(/\s+/g, ' ').trim(), lang);
    if (cand.length > max) {
      // Only shorten a title prefix, never cut the complete sentence body.
      if (cand.startsWith(title) && title.length > 10) {
        const body = f.slice(title.length).replace(/^[.:\s]+/, '');
        const room = max - body.length - 2;
        if (room > 12) {
          let t = title.slice(0, room);
          const sp = t.lastIndexOf(' '); if (sp > 8) t = t.slice(0, sp);
          cand = ensureTerminal(`${t}. ${body}`, lang);
        }
      }
    }
    if (cand.length < min) cand = ensureTerminal(`${cand} ${learn}`, lang);
    if (cand.length >= min && cand.length <= max) return cand;
  }
  let out = ensureTerminal(`${title}. ${suffix} ${brandTail}`.replace(/\s+/g,' ').trim(), lang);
  while (out.length < min) out = ensureTerminal(out.replace(/[.!?]$/, '') + ' ' + learn, lang);
  if (out.length > max) out = trimToMax(out, kind, max, lang);
  return out;
}

function makeDescription(cleanLines, lang, title, type) {
  const kind = langKind(lang);
  const joiner = kind === 'cjk' ? '' : ' ';
  const joined = cleanLines.join(joiner).replace(/\s+/g, ' ').trim();
  if (!joined) return fitToRange(title, lang, title, type);
  let sents = splitSentences(joined, lang);
  // Drop obvious disclaimer/boilerplate sentences and malformed fragments.
  sents = sents.filter(s => {
    if (s.length < (kind === 'cjk' ? 8 : 25)) return false;
    if (/^(disclaimer|отказ от ответственности|免責聲明|免责声明|免責事項|면책|exoneração|descargo|avertissement|haftungsausschluss|esclusione)/i.test(s)) return false;
    if (/no guarantees or commitments|not a decisive predictor|should not be regarded as a decisive|no ofrece ninguna garantía|no offre alcuna garanzia|donne aucune garantie|keine Garantien|não oferece nenhuma garantia|не предоставляет никаких гарантий|no ofrecemos garantía|non forniamo alcuna garanzia/i.test(s)) return false;
    if (/(?:\b(?:from|with|for|and|or|to|of|the|a|an|in|on|by|as|at|is|are|that|which)|bietet|ofrece|offre|fornisce|oferece|предоставляет)\s*[.!?]$/i.test(s)) return false;
    return true;
  });
  if (!sents.length) sents = splitSentences(joined, lang);
  const text = sents.join(joiner);
  if (kind === 'cjk') {
    const count = s => s.replace(/\s+/g, '').length;
    let out = '';
    for (const s of sents) {
      const next = out + s;
      if (count(next) <= 90) out = next;
      if (count(out) >= 40) break;
    }
    if (!out) out = joined;
    return fitToRange(out, lang, title, type);
  }
  if (kind === 'ru') {
    for (const s of sents) if (wordCountRu(s) >= 18 && wordCountRu(s) <= 28) return ensureTerminal(s, lang);
    let out = '';
    for (const s of sents) {
      const next = (out + ' ' + s).trim();
      if (wordCountRu(next) <= 28) out = next;
      if (wordCountRu(out) >= 18) break;
    }
    if (!out) out = sents[0] || text;
    return fitToRange(out, lang, title, type);
  }
  let out = '';
  for (const s of sents) {
    const next = (out + ' ' + s).trim();
    if (next.length <= 155) out = next;
    if (out.length >= 140) break;
  }
  if (!out) out = text;
  return fitToRange(out, lang, title, type);
}

function htmlToMarkdown(fragment, title) {
  let s = fragment
    .replace(/<p\b[^>]*class=["'][^"']*static-form-note[^"']*["'][^>]*>[\s\S]*?<\/p>/gi, ' ')
    .replace(/<(script|style|noscript|svg|iframe|form|nav|button)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  // Tables to markdown before stripping tags.
  s = s.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (full, body) => {
    const rows = [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(m => {
      const cells = [...m[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c => stripTags(c[1]).replace(/\|/g,'\\|'));
      return cells;
    }).filter(r => r.length);
    if (!rows.length) return '';
    const width = Math.max(...rows.map(r => r.length));
    const pad = r => [...r, ...Array(width - r.length).fill('')];
    const out = [];
    out.push('| ' + pad(rows[0]).join(' | ') + ' |');
    out.push('| ' + Array(width).fill('---').join(' | ') + ' |');
    rows.slice(1).forEach(r => out.push('| ' + pad(r).join(' | ') + ' |'));
    return '\n\n' + out.join('\n') + '\n\n';
  });
  s = s.replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi, ' ');
  s = s.replace(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, body) => `\n\n${'#'.repeat(Number(n))} ${stripTags(body)}\n\n`);
  s = s.replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, b) => `\n\n> ${stripTags(b)}\n\n`);
  s = s.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, b) => `\n- ${stripTags(b)}`);
  s = s.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, txt) => {
    const t = stripTags(txt); const h = decodeHtml(href);
    return t && h && !/^(#|javascript:)/i.test(h) ? `[${t}](${h})` : t;
  });
  s = s.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (_, b) => `\n\n${stripTags(b)}\n\n`);
  s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|section|article)>/gi, '\n\n');
  s = stripTags(s.replace(/\n/g, ' §NL§ ')).replace(/§NL§/g, '\n');
  s = s.split('\n').map(l => l.replace(/[ \t]+/g,' ').trim()).filter(l => l && l !== title).join('\n');
  s = s.replace(/\n{3,}/g, '\n\n').trim();
  s = s.split('\n').filter(l => !/^\[[^\]]+\]\([^\)]+\)$/.test(l) || !/^\[(About|Сведения|À propos|Über|Informazioni|О)/i.test(l)).filter(l => !/^By \[Dr\./i.test(l) && !/^\w+ \d{1,2}, 20\d\d/.test(l)).join('\n');
  for (let i = 0; i < 4; i++) s = decodeHtml(s);
  return s.trim();
}

function walkFiles(dir, out=[]) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkFiles(p, out);
    else out.push(p);
  }
  return out;
}

function normalizePercentEncoding(value) {
  return value.replace(/%[0-9a-f]{2}/g, m => m.toUpperCase());
}

// Build clean per-page data first.
const pageData = new Map();
for (const p of manifest) {
  const key = unquotePath(p.path);
  const file = pathForKey(key);
  if (!fs.existsSync(file)) continue;
  let html = fs.readFileSync(file, 'utf8');
  const lang = p.lang || langOfKey(key);
  const title = decodeHtml(getTitle(html));
  const type = typeOf(html);
  const noindex = hasNoindex(html);
  const content = contentHtml(html, type);
  const lines = cleanLinesFromHtml(content, lang, title).map(l => { for (let i=0;i<4;i++) l = decodeHtml(l); return l; });
  let desc = makeDescription(lines, lang, title, type);
  for (let i = 0; i < 4; i++) desc = decodeHtml(desc);
  pageData.set(key, { page:p, key, file, lang, title, type, noindex, content, lines, desc });
}
// Ensure descriptions are unique within each language.
const seenDesc = new Map();
for (const d of pageData.values()) {
  if (d.noindex) continue;
  let k = d.lang + '\u0000' + d.desc;
  if (seenDesc.has(k)) {
    const short = d.title.replace(/\s+/g,' ').trim();
    const kind = langKind(d.lang);
    if (kind === 'cjk') {
      let out = d.desc.replace(/[。]$/,'');
      const room = 90 - 1 - short.length - 1;
      if (out.replace(/\s+/g,'').length > room) out = trimToMax(out, kind, Math.max(30, room), d.lang).replace(/[。]$/,'');
      d.desc = `${out}。${short}。`.replace(/\s+/g,'');
    } else if (kind === 'ru') {
      let base = d.desc.replace(/[.!?]$/,'');
      let words = base.split(/\s+/).filter(Boolean);
      const suffixWords = short.split(/\s+/).filter(Boolean);
      let out = `${base} ${short}.`;
      if (wordCountRu(out) > 28) {
        const allowed = Math.max(10, 28 - suffixWords.length - 0);
        out = `${words.slice(0, allowed).join(' ')} ${short}.`;
      }
      d.desc = ensureTerminal(out, d.lang);
    } else {
      let suffix = ` ${short}.`;
      if (d.desc.length + suffix.length > 155) {
        // Trim the base at a sentence/clause boundary to make room for the unique title.
        const room = 155 - suffix.length;
        let base = d.desc.slice(0, Math.max(60, room - 1)).replace(/\s+\S*$/,'').replace(/[|–—:;,\s]+$/,'');
        if (!/[.!?]$/.test(base)) base += '.';
        d.desc = base + suffix;
      } else {
        d.desc = d.desc.replace(/[.!?]$/,'') + suffix;
      }
      if (d.desc.length > 155) d.desc = trimToMax(d.desc, kind, 155, d.lang);
    }
    k = d.lang + '\u0000' + d.desc;
  }
  seenDesc.set(k, d.key);
}

let changedDescriptions = 0;
let schemaRepairs = 0;
let ogRepairs = 0;
let sidecars = 0;
const referenceGraphs = new Map();

function jsonLdUrls(node, visitor) {
  if (Array.isArray(node)) { node.forEach(x => jsonLdUrls(x, visitor)); return; }
  if (!node || typeof node !== 'object') return;
  visitor(node);
  Object.values(node).forEach(v => jsonLdUrls(v, visitor));
}
function schemaTypes(node) {
  const t = node?.['@type'];
  return Array.isArray(t) ? t : (t ? [t] : []);
}

function fixSchemaNode(node) {
  if (!node || typeof node !== 'object') return;
  const types = schemaTypes(node);
  for (const field of ['url','@id','image','logo']) {
    const val = node[field];
    if (val === undefined) continue;
    const vals = Array.isArray(val) ? val : [val];
    for (let i=0;i<vals.length;i++) {
      let v = vals[i];
      if (v && typeof v === 'object') {
        if (v.url) v.url = fixUrl(v.url, types.includes('Organization') ? 'logo' : 'image');
        if (v['@id']) v['@id'] = fixUrl(v['@id'], types.includes('Organization') ? 'logo' : 'image');
        continue;
      }
      if (typeof v === 'string') {
        vals[i] = fixUrl(v, types.includes('Organization') ? 'logo' : 'image');
      }
    }
    node[field] = Array.isArray(val) ? vals : vals[0];
  }
  if (types.includes('Person')) {
    // Remove broken author page/avatar/social identity claims rather than linking to 404s.
    delete node.url;
    if (node['@id'] && /\/author\//i.test(node['@id'])) delete node['@id'];
    if (node.image) delete node.image;
    if (Array.isArray(node.sameAs)) node.sameAs = node.sameAs.filter(u => !/twitter\.com\/@DrZhangyiwen/i.test(String(u)));
  }
  if (types.includes('Organization')) {
    // Normalize the localized legal-name variants to the site's canonical schema name.
    if (typeof node.name === 'string' && (/SENO|世能|神農|세노|セノ/i.test(node.name) || /^Чжанцзякоу/i.test(node.name))) {
      node.name = 'Zhangjiakou SENO Biotechnology Co., Ltd';
    }
    if (!node.name) node.name = 'Zhangjiakou SENO Biotechnology Co., Ltd';
    if (!node.logo) node.logo = { '@type':'ImageObject', url: LOGO_REAL_URL, width: 192, height: 192 };
    if (node['@id'] && node['@id'] !== `${SITE}/#organization`) node['@id'] = `${SITE}/#organization`;
  }
}
function fixUrl(value, context) {
  if (typeof value !== 'string') return value;
  let v = value;
  if (v.includes('/wp-content/uploads/2025/05/LOGO.png')) {
    v = context === 'image' ? OG_DEFAULT : LOGO_REAL_URL;
  }
  return v;
}
function localExists(url) {
  if (!url || !url.startsWith(SITE)) return true;
  const p = unquotePath(url.slice(SITE.length).split('?')[0] || '/');
  const f = p === '/' ? path.join(dist,'index.html') : path.join(dist, p.slice(1));
  return fs.existsSync(f) || fs.existsSync(path.join(dist, p.slice(1), 'index.html'));
}

function fixGraphLocalUrls(parsed, pageUrl) {
  jsonLdUrls(parsed, (node) => {
    const types = schemaTypes(node);
    for (const field of ['url','@id']) {
      const v = node[field];
      if (typeof v === 'string' && v.startsWith(SITE) && !localExists(v)) {
        if (types.includes('BreadcrumbList')) node[field] = pageUrl + '#breadcrumb';
        else if (types.includes('WebPage')) node[field] = field === '@id' ? pageUrl + '#webpage' : pageUrl;
        else node[field] = pageUrl;
      }
    }
    if (Array.isArray(node.itemListElement)) {
      for (const item of node.itemListElement) {
        if (item && typeof item.item === 'string' && item.item.startsWith(SITE) && !localExists(item.item)) item.item = pageUrl;
      }
    }
  });
}

function fallbackGraph(d) {
  const refLang = d.lang;
  if (!referenceGraphs.has(refLang)) {
    for (const cand of pageData.values()) {
      if (cand.lang !== refLang) continue;
      const h = fs.readFileSync(cand.file,'utf8');
      const m = h.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i);
      if (!m) continue;
      try {
        const parsed = JSON.parse(decodeHtml(m[1]));
        const graph = parsed['@graph'];
        if (Array.isArray(graph) && graph.some(n => schemaTypes(n).includes('Organization'))) {
          referenceGraphs.set(refLang, { graph, pageUrl: cand.key });
          break;
        }
      } catch {}
    }
  }
  const ref = referenceGraphs.get(refLang);
  const pageUrl = `${SITE}${d.key === '/' ? '/' : d.key + '/'}`;
  const nodes = [];
  const web = { '@type':'WebPage', '@id':`${pageUrl}#webpage`, url: pageUrl, name: d.title, description: d.desc, inLanguage: d.lang, isPartOf: { '@id': `${SITE}/#website` } };
  nodes.push(web);
  if (ref) {
    for (const node of ref.graph) {
      const types = schemaTypes(node);
      if (types.includes('Organization') || types.includes('WebSite')) {
        const copy = JSON.parse(JSON.stringify(node));
        fixSchemaNode(copy);
        nodes.push(copy);
      }
    }
  } else {
    nodes.push({ '@type':'Organization', '@id':`${SITE}/#organization`, name:'Zhangjiakou SENO Biotechnology Co., Ltd', url:SITE, logo: { '@type':'ImageObject', url: LOGO_REAL_URL } });
    nodes.push({ '@type':'WebSite', '@id':`${SITE}/#website`, name:'SENO Bird DNA Test', url:SITE, inLanguage:d.lang });
  }
  nodes.push({
    '@type':'BreadcrumbList', '@id':`${pageUrl}#breadcrumb`, itemListElement:[
      { '@type':'ListItem', position:1, name:'Home', item:SITE+'/' },
      { '@type':'ListItem', position:2, name:d.title, item:pageUrl },
    ],
  });
  if (d.type === 'post') {
    const node = { '@type':'BlogPosting', '@id':`${pageUrl}#article`, headline:d.title, url:pageUrl, mainEntityOfPage:pageUrl, description:d.desc, inLanguage:d.lang, author:{ '@type':'Person', name:'Dr. Wang', worksFor:{ '@id':`${SITE}/#organization` } }, publisher:{ '@id':`${SITE}/#organization` } };
    nodes.push(node);
  }
  return { '@context':'https://schema.org', '@graph':nodes };
}

for (const d of pageData.values()) {
  let html = fs.readFileSync(d.file, 'utf8');
  let newDesc = d.desc;
  if (!d.noindex && d.desc && d.desc !== getMeta(html, 'description')) {
    html = setDescription(html, newDesc);
    html = setPropertyMeta(html, 'og:description', newDesc);
    html = setNamedMeta(html, 'name', 'twitter:description', newDesc);
    changedDescriptions += 1;
  }

  // Live tracking cleanup.
  html = html.replace(/\?utm_source=chatgpt\.com/gi, '').replace(/&(?:amp;)?utm_source=chatgpt\.com/gi, '');
  // Remove anchors nested inside accordion buttons (invalid nested interactive controls).
  html = html.replace(/(<button\b[^>]*kt-blocks-accordion-header[^>]*>[\s\S]*?)<a\b[^>]*>([\s\S]*?)<\/a>([\s\S]*?<\/button>)/gi, (full, pre, inner, post) => pre + '<span>' + inner + '</span>' + post);
  // Remove empty template credit anchor.
  html = html.replace(/<a\b[^>]*href=["']https:\/\/startertemplatecloud\.com\/e28\/#["'][^>]*>\s*<\/a>/gi, '');

  // Fix OG/Twitter image URLs that do not resolve locally.
  for (const prop of ['og:image','twitter:image']) {
    const re = new RegExp(`<meta\b[^>]*\b(?:property|name)=["']${prop}["'][^>]*>`, 'i');
    const m = html.match(re);
    if (!m) continue;
    const cur = getAttr(m[0], 'content');
    if (!cur) continue;
    let next = cur;
    if (/\/wp-content\/uploads\/2025\/05\/LOGO\.png/i.test(cur) || !localExists(cur)) next = OG_DEFAULT;
    if (next !== cur) { html = html.replace(m[0], m[0].replace(/content=["'][^"']*["']/i, `content="${escapeHtml(next)}"`)); ogRepairs += 1; }
    if (/oembed|OG_DEFAULT|\/theme\/og-default\.png/.test(next) || next === OG_DEFAULT) {
      html = html.replace(/(<meta\b[^>]*property=["']og:image:width["'][^>]*content=["'])[^"']*/i, '$11200');
      html = html.replace(/(<meta\b[^>]*property=["']og:image:height["'][^>]*content=["'])[^"']*/i, '$1630');
    }
  }

  // Fix JSON-LD blocks.
  const pageHasOrg = /"@type"\s*:\s*"Organization"/.test(html) || /"@type"\s*:\s*\[[^\]]*"Organization"/.test(html);
  html = html.replace(/<script([^>]*application\/ld\+json[^>]*)>([\s\S]*?)<\/script>/gi, (full, attrs, body) => {
    let parsed;
    try { parsed = JSON.parse(decodeHtml(body)); } catch { return full; }
    const hasOrg = (parsed['@graph'] || [parsed]).some(n => schemaTypes(n).includes('Organization'));
    if (!hasOrg && !pageHasOrg) {
      const replacement = fallbackGraph({ ...d, desc: newDesc });
      schemaRepairs += 1;
      return `<script${attrs}>${JSON.stringify(replacement)}</script>`;
    }
    // Update WebPage/Organization logos and bad person URLs.
    jsonLdUrls(parsed, fixSchemaNode);
    fixGraphLocalUrls(parsed, `${SITE}${d.key === '/' ? '/' : d.key + '/'}`);
    schemaRepairs += 1;
    return `<script${attrs}>${JSON.stringify(parsed)}</script>`;
  });

  // Add read-only notice to any form page still missing one.
  if (/<form\b/i.test(html) && !/static-form-note/.test(html)) {
    const note = `<p class="static-form-note" role="note" style="border-left:4px solid #b7791f;background:#fffaf0;padding:12px 14px;margin:16px 0;font-size:14px;line-height:1.55">This static archive cannot process form submissions. Please use the contact details on this page.</p>`;
    html = html.replace(/(<form\b[^>]*>)/i, `${note}$1`);
  }

  fs.writeFileSync(d.file, html);

  // Structured markdown sidecar generated from the content container.
  if (!d.noindex) {
    const md = decodeHtml(htmlToMarkdown(d.content, d.title));
    const url = `${SITE}${d.key === '/' ? '/' : d.key + '/'}`;
    const out = `# ${d.title}\n\nURL: ${url}\n\n${md}\n\n---\n\n${newDesc}\n`;
    fs.writeFileSync(path.join(path.dirname(d.file), 'index.md'), out);
    sidecars += 1;
  }
}

// Rebuild llms.txt from final descriptions and titles.
const visible = [...pageData.values()].filter(d => !d.noindex);
const llms = ['# birdstesting.com','', '> Bird DNA testing services and kits from Zhangjiakou SENO Biotechnology Co., Ltd. The site covers avian DNA testing, racing-pigeon performance, pathogen testing, sample guidance, and product documentation in ten languages.','',`## Pages (${visible.length})`,''];
for (const d of visible) {
  const url = `${SITE}${d.key === '/' ? '/' : d.key + '/'}`;
  llms.push(`- [${d.title}](${url}): ${d.desc}`);
}
fs.writeFileSync(path.join(dist, 'llms.txt'), llms.join('\n') + '\n');

// Normalize every percent-encoded URL in public output to uppercase. Cloudflare
// Pages 307s lowercase escapes to uppercase; aligning sitemap/canonical/internal
// links removes that extra hop.
for (const file of walkFiles(dist)) {
  if (!/\.(?:html|xml|txt|md)$/i.test(file) && path.basename(file) !== '_redirects') continue;
  const s = fs.readFileSync(file, 'utf8');
  const n = normalizePercentEncoding(s);
  if (n !== s) fs.writeFileSync(file, n);
}

// Add cache headers for versioned theme assets if missing.
const headersFile = path.join(dist, '_headers');
if (fs.existsSync(headersFile)) {
  let headers = fs.readFileSync(headersFile, 'utf8');
  if (!headers.includes('/theme/site.css')) {
    headers += '\n# versioned theme assets\n/theme/site.css\n  Cache-Control: public, max-age=31536000, immutable\n\n/theme/theme.js\n  Cache-Control: public, max-age=31536000, immutable\n';
    fs.writeFileSync(headersFile, headers);
  }
}

console.log(`Audit fixes complete: descriptions ${changedDescriptions}, schema pages ${schemaRepairs}, og fixes ${ogRepairs}, sidecars ${sidecars}, llms ${visible.length}.`);
