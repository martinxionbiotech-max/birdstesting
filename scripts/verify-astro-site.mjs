#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const htmlRoot = path.join(root, 'src', 'html');
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, 'src', 'data', 'pages.json'), 'utf8'),
);

const errors = [];
const missingPageLinks = new Map();
const missingAssets = new Map();
const multipleMainSources = [];
const sourceCanonicalExceptions = [];

const rawTextElements = new Set([
  'script',
  'style',
  'textarea',
  'title',
  'xmp',
]);

const assetLinkRels = new Set([
  'apple-touch-icon',
  'icon',
  'manifest',
  'mask-icon',
  'modulepreload',
  'preload',
  'stylesheet',
]);

const assetExtensions = new Set([
  'avif',
  'css',
  'eot',
  'gif',
  'ico',
  'jpeg',
  'jpg',
  'js',
  'json',
  'mjs',
  'mp3',
  'mp4',
  'otf',
  'pdf',
  'png',
  'svg',
  'ttf',
  'txt',
  'wav',
  'webm',
  'webp',
  'woff',
  'woff2',
  'xml',
  'zip',
]);

const namedEntities = {
  amp: '&',
  apos: "'",
  bull: '\u2022',
  cent: '\u00a2',
  copy: '\u00a9',
  deg: '\u00b0',
  divide: '\u00f7',
  euro: '\u20ac',
  gt: '>',
  hellip: '\u2026',
  laquo: '\u00ab',
  larr: '\u2190',
  ldquo: '\u201c',
  lsquo: '\u2018',
  lt: '<',
  mdash: '\u2014',
  middot: '\u00b7',
  minus: '\u2212',
  nbsp: '\u00a0',
  ndash: '\u2013',
  para: '\u00b6',
  plusmn: '\u00b1',
  pound: '\u00a3',
  quot: '"',
  raquo: '\u00bb',
  rarr: '\u2192',
  rdquo: '\u201d',
  reg: '\u00ae',
  rsquo: '\u2019',
  sect: '\u00a7',
  times: '\u00d7',
  trade: '\u2122',
  yen: '\u00a5',
};

function fail(message) {
  errors.push(message);
}

function decodeEntities(value) {
  return value.replace(
    /&(?:#(\d+)|#x([0-9a-f]+)|([a-z][a-z0-9]+));/gi,
    (entity, decimal, hexadecimal, named) => {
      if (decimal || hexadecimal) {
        const codePoint = decimal
          ? Number(decimal)
          : Number.parseInt(hexadecimal, 16);
        try {
          return String.fromCodePoint(codePoint);
        } catch {
          return entity;
        }
      }

      return namedEntities[named.toLowerCase()] ?? entity;
    },
  );
}

function walkFiles(directory) {
  const files = [];

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(absolutePath));
    } else {
      files.push(absolutePath);
    }
  }

  return files;
}

function startsWithIgnoreCase(source, position, search) {
  return (
    source.slice(position, position + search.length).toLowerCase() === search
  );
}

function findTagEnd(source, from) {
  let quote = '';

  for (let position = from; position < source.length; position += 1) {
    const character = source[position];

    if (quote) {
      if (character === quote) quote = '';
      continue;
    }

    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }

    if (character === '>') return position + 1;
  }

  return -1;
}

function findNextTag(source, from) {
  let position = source.indexOf('<', from);

  while (position !== -1) {
    if (source.startsWith('<!--', position)) {
      const commentEnd = source.indexOf('-->', position + 4);
      if (commentEnd === -1) throw new Error('Unterminated HTML comment');
      position = source.indexOf('<', commentEnd + 3);
      continue;
    }

    if (source.startsWith('<![CDATA[', position)) {
      const cdataEnd = source.indexOf(']]>', position + 9);
      if (cdataEnd === -1) throw new Error('Unterminated CDATA section');
      position = source.indexOf('<', cdataEnd + 3);
      continue;
    }

    const firstCharacter = source[position + 1];

    if (firstCharacter === '!' || firstCharacter === '?') {
      const declarationEnd = findTagEnd(source, position + 2);
      if (declarationEnd === -1) throw new Error('Unterminated declaration');
      position = source.indexOf('<', declarationEnd);
      continue;
    }

    const closing = firstCharacter === '/';
    let nameStart = position + (closing ? 2 : 1);

    while (/\s/.test(source[nameStart] ?? '')) nameStart += 1;

    if (!/[A-Za-z]/.test(source[nameStart] ?? '')) {
      position = source.indexOf('<', position + 1);
      continue;
    }

    let nameEnd = nameStart + 1;
    while (/[A-Za-z0-9:_-]/.test(source[nameEnd] ?? '')) nameEnd += 1;

    const followingCharacter = source[nameEnd];
    if (
      followingCharacter !== undefined &&
      !/[\s/>]/.test(followingCharacter)
    ) {
      position = source.indexOf('<', nameEnd);
      continue;
    }

    const end = findTagEnd(source, nameEnd);
    if (end === -1) {
      throw new Error(
        `Unterminated ${source.slice(nameStart, nameEnd)} tag`,
      );
    }

    const raw = source.slice(position, end);

    return {
      name: source.slice(nameStart, nameEnd).toLowerCase(),
      start: position,
      end,
      closing,
      selfClosing: !closing && /\/\s*>$/.test(raw),
      raw,
    };
  }

  return null;
}

function findRawClose(source, tag) {
  const closingPrefix = `</${tag.name}`;
  let position = tag.end;

  while ((position = source.indexOf('<', position)) !== -1) {
    if (startsWithIgnoreCase(source, position, closingPrefix)) {
      const boundary = source[position + closingPrefix.length];
      if (boundary === '>' || boundary === '/' || /\s/.test(boundary ?? '')) {
        const end = findTagEnd(source, position + closingPrefix.length);
        if (end === -1) {
          throw new Error(`Unterminated closing ${tag.name} tag`);
        }
        return { start: position, end };
      }
    }
    position += 1;
  }

  throw new Error(`Missing closing </${tag.name}> tag`);
}

function scanDocument(source) {
  const tags = [];
  const styleTexts = [];
  let position = 0;

  while (position < source.length) {
    const tag = findNextTag(source, position);
    if (!tag) break;

    tags.push(tag);

    if (
      !tag.closing &&
      !tag.selfClosing &&
      rawTextElements.has(tag.name)
    ) {
      const closing = findRawClose(source, tag);
      if (tag.name === 'style') {
        styleTexts.push(source.slice(tag.end, closing.start));
      }
      position = closing.end;
    } else {
      position = tag.end;
    }
  }

  return { tags, styleTexts };
}

function parseAttributes(tag) {
  const attributes = {};
  const opening = /^<\s*\/?\s*[A-Za-z][A-Za-z0-9:_-]*/.exec(tag.raw);
  const remainder = tag.raw.slice(opening?.[0].length ?? 1);
  const attributePattern =
    /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;

  while ((match = attributePattern.exec(remainder))) {
    const name = match[1].toLowerCase();
    if (!(name in attributes)) {
      attributes[name] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '');
    }
  }

  return attributes;
}

function extractFirstElement(source, tags, name) {
  let depth = 0;
  let start = -1;

  for (const tag of tags) {
    if (tag.name !== name) continue;

    if (!tag.closing) {
      if (tag.selfClosing) return tag.raw;
      if (depth === 0) start = tag.start;
      depth += 1;
      continue;
    }

    if (depth > 0) {
      depth -= 1;
      if (depth === 0 && start !== -1) {
        return source.slice(start, tag.end);
      }
    }
  }

  return null;
}

function normalizedText(markup) {
  const withoutStaticNotes = markup.replace(
    /<p\b[^>]*class=["'][^"']*static-form-note[^"']*["'][^>]*>[\s\S]*?<\/p>/gi,
    ' ',
  );
  const withoutComments = withoutStaticNotes.replace(/<!--[\s\S]*?-->/g, ' ');
  const withoutEmbeddedContent = withoutComments.replace(
    /<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
    ' ',
  );
  const withoutTags = withoutEmbeddedContent.replace(/<[^>]*>/g, ' ');

  return decodeEntities(withoutTags).replace(/\s+/g, ' ').trim();
}

function hasAssetExtension(pathname) {
  const lastSegment = pathname.split('/').filter(Boolean).at(-1) ?? '';
  const match = /\.([a-z0-9]+)$/i.exec(lastSegment);
  return match ? assetExtensions.has(match[1].toLowerCase()) : false;
}

function classifyReference(value) {
  const decoded = decodeEntities(value).trim();
  if (!decoded || decoded.startsWith('#')) return { type: 'ignore' };

  if (/^(?:data|mailto|tel|javascript|blob|about):/i.test(decoded)) {
    return { type: 'ignore' };
  }

  if (decoded.startsWith('//') || /^https?:\/\//i.test(decoded)) {
    let url;
    try {
      url = new URL(decoded, 'https://birdstesting.com');
    } catch {
      return { type: 'invalid', value: decoded };
    }

    if (/^(?:www\.)?birdstesting\.com$/i.test(url.hostname)) {
      return { type: 'absolute-source', url, value: decoded };
    }

    return { type: 'external', url, value: decoded };
  }

  if (decoded.startsWith('/')) {
    let url;
    try {
      url = new URL(decoded, 'https://birdstesting.com');
    } catch {
      return { type: 'invalid', value: decoded };
    }
    return { type: 'root', url, value: decoded };
  }

  return { type: 'relative', value: decoded };
}

function extractSrcset(value) {
  return value
    .split(',')
    .map((candidate) => candidate.trim().split(/\s+/)[0] ?? '')
    .filter(Boolean);
}

function extractCssUrls(css) {
  const urls = [];
  const pattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi;
  let match;

  while ((match = pattern.exec(css))) {
    const value = (match[1] ?? match[2] ?? match[3] ?? '').trim();
    if (value) urls.push(value);
  }

  return urls;
}

if (!fs.existsSync(dist)) {
  console.error('dist/ does not exist. Run npm run build first.');
  process.exitCode = 1;
} else {
  const distFiles = walkFiles(dist);
  const relativeFiles = distFiles.map((file) =>
    path.relative(dist, file).split(path.sep).join('/'),
  );
  const fileSet = new Set(relativeFiles);
  const indexFiles = relativeFiles.filter(
    (file) => file === 'index.html' || file.endsWith('/index.html'),
  );
  const indexRoutes = new Map();

  for (const file of indexFiles) {
    const directory = path.posix.dirname(file);
    const route = directory === '.' ? '/' : `/${directory}/`;
    indexRoutes.set(route, file);
  }

  function safeDecode(value) {
    try {
      return decodeURIComponent(value);
    } catch {
      return null;
    }
  }

  function resolveLocalPath(pathname, allowIndex) {
    const decoded = safeDecode(pathname);
    if (decoded === null) return false;

    const pathOnly = decoded.split(/[?#]/)[0].replace(/\\/g, '/');
    const withoutLeadingSlash = pathOnly.replace(/^\/+/, '');
    const normalized = path.posix.normalize(`/${withoutLeadingSlash}`).slice(1);

    if (!normalized) return fileSet.has('index.html');

    if (pathOnly.endsWith('/')) {
      return fileSet.has(`${normalized.replace(/\/+$/, '')}/index.html`);
    }

    if (fileSet.has(normalized)) return true;

    return (
      allowIndex &&
      fileSet.has(`${normalized.replace(/\/+$/, '')}/index.html`)
    );
  }

  function registerMissing(collection, kind, target, pageRoute) {
    const key = `${kind}\u0000${target}`;
    const current = collection.get(key) ?? {
      kind,
      target,
      occurrences: 0,
      pages: new Set(),
    };
    current.occurrences += 1;
    current.pages.add(pageRoute);
    collection.set(key, current);
  }

  const expectedOutputs = new Map();
  const seenOutputs = new Set();
  let manifestOutputsFound = 0;

  for (const page of manifest) {
    const decodedPath = safeDecode(page.path);
    if (decodedPath === null) {
      fail(`Manifest path cannot be decoded: ${page.path}`);
      continue;
    }

    const relativePath = decodedPath.replace(/^\/+/, '');
    const output = relativePath
      ? `${relativePath.replace(/\/+$/, '')}/index.html`
      : 'index.html';

    if (seenOutputs.has(output)) {
      fail(`Duplicate manifest output path: ${output}`);
      continue;
    }

    seenOutputs.add(output);
    expectedOutputs.set(output, page);

    if (!fileSet.has(output)) {
      fail(`Missing output for ${page.path}: dist/${output}`);
    } else {
      manifestOutputsFound += 1;
    }
  }

  for (const output of indexFiles) {
    if (!expectedOutputs.has(output)) {
      fail(`Unexpected index.html output: dist/${output}`);
    }
  }

  const sitemapPath = path.join(dist, 'sitemap-0.xml');
  const sitemapIndexPath = path.join(dist, 'sitemap-index.xml');
  const robotsPath = path.join(dist, 'robots.txt');
  let sitemapUrlCount = 0;

  if (!fs.existsSync(sitemapPath)) {
    fail('Missing dist/sitemap-0.xml');
  } else {
    const sitemap = fs.readFileSync(sitemapPath, 'utf8');
    sitemapUrlCount = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].length;
    if (sitemapUrlCount < 1 || sitemapUrlCount > manifest.length) {
      fail(
        `Sitemap URL count is ${sitemapUrlCount}; expected 1..${manifest.length} (indexable subset)`,
      );
    }
  }

  if (!fs.existsSync(sitemapIndexPath)) fail('Missing dist/sitemap-index.xml');
  if (!fs.existsSync(robotsPath)) fail('Missing dist/robots.txt');

  let markerPasses = 0;
  let canonicalPasses = 0;
  let sourceCanonicalPages = 0;
  let langPasses = 0;
  let mainTextPasses = 0;
  let rootPageLinkOccurrences = 0;
  let rootAssetOccurrences = 0;
  let absoluteSourceLinkOccurrences = 0;
  let externalLinkOccurrences = 0;
  let absoluteSourceAssetOccurrences = 0;
  let externalAssetOccurrences = 0;
  let relativeAssetOccurrences = 0;
  let assetAnchorOccurrences = 0;
  const rootPageLinks = new Set();
  const rootAssets = new Set();
  const absoluteSourceLinks = new Set();

  function addRootAsset(value, pageRoute) {
    const reference = classifyReference(value);
    if (reference.type === 'ignore') return;

    if (reference.type === 'absolute-source') {
      absoluteSourceAssetOccurrences += 1;
      return;
    }

    if (reference.type === 'external') {
      externalAssetOccurrences += 1;
      return;
    }

    if (reference.type === 'relative') {
      relativeAssetOccurrences += 1;
      return;
    }

    if (reference.type === 'invalid') {
      registerMissing(
        missingAssets,
        'Invalid reference',
        reference.value,
        pageRoute,
      );
      return;
    }

    const localPath = reference.url.pathname;
    rootAssetOccurrences += 1;
    rootAssets.add(localPath);

    if (!resolveLocalPath(localPath, false)) {
      registerMissing(missingAssets, 'Missing asset', localPath, pageRoute);
    }
  }

  for (const [output, page] of expectedOutputs) {
    if (!fileSet.has(output)) continue;

    const pageRoute = page.path;
    const builtSource = fs.readFileSync(path.join(dist, output), 'utf8');
    const sourceSource = fs.readFileSync(path.join(htmlRoot, page.file), 'utf8');
    let builtScan;
    let sourceScan;

    try {
      builtScan = scanDocument(builtSource);
    } catch (error) {
      fail(`${pageRoute}: cannot scan built HTML: ${error.message}`);
      continue;
    }

    try {
      sourceScan = scanDocument(sourceSource);
    } catch (error) {
      fail(`${pageRoute}: cannot scan source HTML (${page.file}): ${error.message}`);
      continue;
    }

    const sourceMainCount = sourceScan.tags.filter(
      (tag) => !tag.closing && tag.name === 'main',
    ).length;

    if (sourceMainCount > 1) {
      multipleMainSources.push(`${page.file} -> ${pageRoute} (${sourceMainCount})`);
    }

    const openTags = builtScan.tags.filter((tag) => !tag.closing);
    const parsedTags = openTags.map((tag) => ({
      tag,
      attributes: parseAttributes(tag),
    }));
    const htmlTag = parsedTags.find(({ tag }) => tag.name === 'html');
    const builtLang = htmlTag?.attributes.lang ?? '';
    const hasHeader = openTags.some((tag) => tag.name === 'header');
    const hasMain = openTags.some((tag) => tag.name === 'main');
    const hasMainClose = builtScan.tags.some(
      (tag) => tag.closing && tag.name === 'main',
    );
    const hasFooter = openTags.some((tag) => tag.name === 'footer');
    const hasTitle = openTags.some((tag) => tag.name === 'title');
    const hasCanonical = parsedTags.some(
      ({ tag, attributes }) =>
        tag.name === 'link' &&
        (attributes.rel ?? '')
          .toLowerCase()
          .split(/\s+/)
          .includes('canonical'),
    );
    const sourceParsedTags = sourceScan.tags
      .filter((tag) => !tag.closing)
      .map((tag) => ({ tag, attributes: parseAttributes(tag) }));
    const sourceHasCanonical = sourceParsedTags.some(
      ({ tag, attributes }) =>
        tag.name === 'link' &&
        (attributes.rel ?? '')
          .toLowerCase()
          .split(/\s+/)
          .includes('canonical'),
    );
    const sourceRobots = sourceParsedTags
      .filter(
        ({ tag, attributes }) =>
          tag.name === 'meta' && (attributes.name ?? '').toLowerCase() === 'robots',
      )
      .map(({ attributes }) => attributes.content ?? '')
      .join(' ')
      .toLowerCase();

    const markerPass =
      hasHeader && hasMain && hasMainClose && hasFooter && hasTitle;
    if (markerPass) markerPasses += 1;

    if (!hasHeader) fail(`${pageRoute}: missing <header> tag`);
    if (!hasMain) fail(`${pageRoute}: missing <main> tag`);
    if (!hasMainClose) fail(`${pageRoute}: missing </main> tag`);
    if (!hasFooter) fail(`${pageRoute}: missing <footer> tag`);
    if (!hasTitle) fail(`${pageRoute}: missing <title> tag`);

    if (sourceHasCanonical) {
      sourceCanonicalPages += 1;
      if (hasCanonical) {
        canonicalPasses += 1;
      } else {
        fail(`${pageRoute}: source canonical link missing from output`);
      }
    } else if (hasCanonical) {
      if (sourceRobots.includes('noindex')) {
        sourceCanonicalExceptions.push(pageRoute);
      } else {
        fail(`${pageRoute}: output adds a canonical link absent from the source`);
      }
    } else if (sourceRobots.includes('noindex')) {
      sourceCanonicalExceptions.push(pageRoute);
    } else {
      fail(`${pageRoute}: source has no canonical and is not noindex`);
    }

    if (builtLang === page.lang) {
      langPasses += 1;
    } else {
      fail(
        `${pageRoute}: output lang "${builtLang}" does not match manifest lang "${page.lang}"`,
      );
    }

    const builtMain = extractFirstElement(builtSource, builtScan.tags, 'main');
    const sourceMain = extractFirstElement(sourceSource, sourceScan.tags, 'main');

    if (!sourceMain) {
      fail(`${pageRoute}: source ${page.file} has no parseable <main>`);
    } else if (!builtMain) {
      fail(`${pageRoute}: built output has no parseable <main>`);
    } else if (normalizedText(sourceMain) === normalizedText(builtMain)) {
      mainTextPasses += 1;
    } else {
      fail(`${pageRoute}: normalized <main> text differs from ${page.file}`);
    }

    for (const { tag, attributes } of parsedTags) {
      if (tag.name === 'a' || tag.name === 'area') {
        const href = attributes.href ?? '';
        const reference = classifyReference(href);

        if (reference.type === 'absolute-source') {
          absoluteSourceLinkOccurrences += 1;
          absoluteSourceLinks.add(reference.url.href);
        } else if (reference.type === 'external') {
          externalLinkOccurrences += 1;
        } else if (reference.type === 'root') {
          const localPath = reference.url.pathname;
          const assetAnchor =
            localPath.startsWith('/wp-content/') ||
            localPath.startsWith('/wp-includes/') ||
            hasAssetExtension(localPath);

          if (assetAnchor) {
            assetAnchorOccurrences += 1;
            addRootAsset(href, pageRoute);
          } else {
            rootPageLinkOccurrences += 1;
            rootPageLinks.add(localPath);

            if (!resolveLocalPath(localPath, true)) {
              registerMissing(
                missingPageLinks,
                'Missing page link',
                localPath,
                pageRoute,
              );
            }
          }
        }
      }

      if (tag.name === 'link') {
        const relTokens = (attributes.rel ?? '')
          .toLowerCase()
          .split(/\s+/)
          .filter(Boolean);

        if (relTokens.some((rel) => assetLinkRels.has(rel))) {
          if (attributes.href) addRootAsset(attributes.href, pageRoute);
          for (const source of extractSrcset(attributes.imagesrcset ?? '')) {
            addRootAsset(source, pageRoute);
          }
        }
      }

      if (tag.name === 'script' && attributes.src) {
        addRootAsset(attributes.src, pageRoute);
      }

      if (tag.name === 'img') {
        for (const attribute of [
          'src',
          'data-src',
          'data-lazy-src',
        ]) {
          if (attributes[attribute]) addRootAsset(attributes[attribute], pageRoute);
        }
        for (const attribute of ['srcset', 'data-srcset']) {
          for (const source of extractSrcset(attributes[attribute] ?? '')) {
            addRootAsset(source, pageRoute);
          }
        }
      }

      if (tag.name === 'source') {
        if (attributes.src) addRootAsset(attributes.src, pageRoute);
        for (const source of extractSrcset(attributes.srcset ?? '')) {
          addRootAsset(source, pageRoute);
        }
        for (const source of extractSrcset(attributes['data-srcset'] ?? '')) {
          addRootAsset(source, pageRoute);
        }
      }

      if (tag.name === 'video') {
        if (attributes.src) addRootAsset(attributes.src, pageRoute);
        if (attributes.poster) addRootAsset(attributes.poster, pageRoute);
      }

      if (tag.name === 'audio' && attributes.src) {
        addRootAsset(attributes.src, pageRoute);
      }

      if (tag.name === 'track' && attributes.src) {
        addRootAsset(attributes.src, pageRoute);
      }

      if (tag.name === 'embed' && attributes.src) {
        addRootAsset(attributes.src, pageRoute);
      }

      if (tag.name === 'object' && attributes.data) {
        addRootAsset(attributes.data, pageRoute);
      }

      if (tag.name === 'iframe' && attributes.src) {
        addRootAsset(attributes.src, pageRoute);
      }

      if (tag.name === 'input' && attributes.type?.toLowerCase() === 'image') {
        if (attributes.src) addRootAsset(attributes.src, pageRoute);
      }

      if (tag.name === 'use' || tag.name === 'image') {
        if (attributes.href) addRootAsset(attributes.href, pageRoute);
        if (attributes['xlink:href']) {
          addRootAsset(attributes['xlink:href'], pageRoute);
        }
      }

      if (attributes.style) {
        for (const cssUrl of extractCssUrls(attributes.style)) {
          addRootAsset(cssUrl, pageRoute);
        }
      }
    }

    for (const css of builtScan.styleTexts) {
      for (const cssUrl of extractCssUrls(css)) {
        addRootAsset(cssUrl, pageRoute);
      }
    }
  }

  for (const missing of missingPageLinks.values()) {
    const examples = [...missing.pages].slice(0, 5).join(', ');
    fail(
      `${missing.kind} ${missing.target} (${missing.occurrences} occurrence(s); pages: ${examples})`,
    );
  }

  for (const missing of missingAssets.values()) {
    const examples = [...missing.pages].slice(0, 5).join(', ');
    fail(
      `${missing.kind} ${missing.target} (${missing.occurrences} occurrence(s); pages: ${examples})`,
    );
  }

  console.log('Astro mirror verification');
  console.log(`- Manifest routes: ${manifest.length}`);
  console.log(`- Dist index.html files: ${indexFiles.length}`);
  console.log(`- Manifest outputs found: ${manifestOutputsFound}/${manifest.length}`);
  console.log(`- Sitemap URLs in sitemap-0.xml: ${sitemapUrlCount}`);
  console.log(`- Required layout markers: ${markerPasses}/${manifest.length} pages`);
  console.log(
    `- Source-backed canonical links: ${canonicalPasses}/${sourceCanonicalPages} pages with source canonicals`,
  );
  console.log(
    `- Source pages without canonical (noindex, preserved): ${sourceCanonicalExceptions.length}`,
  );
  console.log(`- Matching html lang values: ${langPasses}/${manifest.length} pages`);
  console.log(`- Unchanged normalized <main> text: ${mainTextPasses}/${manifest.length} pages`);
  console.log(
    `- Root-relative page links: ${rootPageLinkOccurrences} occurrences, ${rootPageLinks.size} unique paths`,
  );
  console.log(
    `- Root-relative asset references: ${rootAssetOccurrences} occurrences, ${rootAssets.size} unique paths`,
  );
  console.log(
    `- Root-relative asset anchors checked: ${assetAnchorOccurrences} occurrences`,
  );
  console.log(
    `- Absolute birdstesting.com links allowed: ${absoluteSourceLinkOccurrences} occurrences, ${absoluteSourceLinks.size} unique URLs`,
  );
  console.log(`- External links ignored: ${externalLinkOccurrences} occurrences`);
  console.log(
    `- Absolute source-host asset references allowed: ${absoluteSourceAssetOccurrences} occurrences`,
  );
  console.log(`- External asset references ignored: ${externalAssetOccurrences} occurrences`);
  console.log(`- Relative asset references not checked: ${relativeAssetOccurrences} occurrences`);
  console.log(
    `- Source pages with multiple <main> tags (first used): ${multipleMainSources.length}`,
  );

  if (multipleMainSources.length) {
    for (const source of multipleMainSources) console.log(`  - ${source}`);
  }

  if (sourceCanonicalExceptions.length) {
    console.log('  Source canonical exceptions:');
    for (const pageRoute of sourceCanonicalExceptions) {
      console.log(`  - ${pageRoute}`);
    }
  }

  if (errors.length) {
    console.log(`\nVerification failed with ${errors.length} error(s):`);
    for (const error of errors) console.log(`- ${error}`);
    process.exitCode = 1;
  } else {
    console.log('\nVerification passed.');
  }
}
